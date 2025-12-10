import { Router, Request, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { callOpenRouter } from '../config/openrouter.js';
import { authMiddleware, optionalAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Helper function to call AI with fallback
async function callAI(prompt: string, options?: { 
  timeout?: number; 
  temperature?: number; 
  maxTokens?: number; 
}): Promise<string | null> {
  return await callOpenRouter(prompt, {
    timeout: options?.timeout || 60000,
    temperature: options?.temperature || 0.7,
    maxTokens: options?.maxTokens || 2048,
  });
}

// Pure AI-powered natural language search
router.post('/search', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { query } = req.body;

    if (!query || query.length < 3) {
      res.status(400).json({ error: 'Query must be at least 3 characters' });
      return;
    }

    console.log('🔍 Pure AI Search query:', query);

    // Use AI to understand the search query naturally
    const searchPrompt = `You are an intelligent search assistant for an Indian event platform. Parse this natural language search query and extract search parameters.

User's search query: "${query}"

Context: Today is ${new Date().toLocaleDateString('en-IN')} and we're searching for events in India.

Return ONLY a valid JSON object with these exact fields:
{
  "searchTerms": ["array", "of", "relevant", "keywords"],
  "cities": ["array", "of", "all", "possible", "city", "name", "variations"],
  "category": "tech or social (no quotes if null, use JSON null)",
  "priceFilter": "free/budget/any",
  "timeframe": "today/tomorrow/week/month/any",
  "intent": "brief description of what user wants"
}

Rules for city detection (CRITICAL):
- If user mentions a city, return ALL common name variations in the "cities" array
- Examples: "Bangalore" → ["Bangalore", "Bengaluru", "Bengaluru Urban"]
- Examples: "Bombay" → ["Mumbai", "Bombay"]
- Examples: "Madras" → ["Chennai", "Madras"]
- Examples: "Calcutta" → ["Kolkata", "Calcutta"]
- Examples: "Poona" → ["Pune", "Poona"]
- Examples: "Delhi" → ["Delhi", "New Delhi", "NCR"]
- For single-name cities, still use array: "Hyderabad" → ["Hyderabad"]
- If no city detected, use empty array: []

Other rules:
- Detect tech events: programming, coding, hackathon, workshop, AI, tech, developer, startup, technical
- Detect social events: party, concert, music, cultural, networking, meetup, fun
- Price: "free" events, "budget/cheap/affordable" = budget events, otherwise "any"
- Time: today, tomorrow, this week, this month, or "any"
- searchTerms: meaningful keywords ONLY (exclude "event", "events", "tech", "technical", "social", category names, city names, common words)
- searchTerms should be EMPTY array if query is just category + city (e.g., "social events in bangalore", "technical events in bombay")

Return ONLY the JSON object.`;

    const aiResponse = await callAI(searchPrompt, { 
      timeout: 15000, 
      temperature: 0.3 
    });
    let searchParams: any = {};

    if (aiResponse) {
      try {
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          searchParams = JSON.parse(jsonMatch[0]);
          console.log('🧠 AI understood search as:', searchParams);
        }
      } catch (parseError) {
        console.log('❌ Failed to parse AI search response');
      }
    }

    // Fallback if AI fails - but don't override category if it was detected
    if (!searchParams.category && !searchParams.cities && (!searchParams.searchTerms || searchParams.searchTerms.length === 0)) {
      searchParams.searchTerms = query.split(/\s+/).filter(w => w.length > 2);
      console.log('🔄 Fallback to keyword search:', searchParams.searchTerms);
    }

    // Build database query based on AI understanding
    let dbQuery = supabase
      .from('events')
      .select('*, users!organizer_id(id, email, profile_data)')
      .eq('status', 'published')
      .gte('date', new Date().toISOString());

    // Apply AI-detected filters
    if (searchParams.cities && Array.isArray(searchParams.cities) && searchParams.cities.length > 0) {
      console.log(`🏙️ Filtering by cities: ${searchParams.cities.join(', ')}`);
      // Match any of the city variations using OR conditions
      const cityConditions = searchParams.cities.map((city: string) => 
        `location_data->>city.ilike.%${city}%`
      ).join(',');
      dbQuery = dbQuery.or(cityConditions);
    }

    if (searchParams.category && searchParams.category !== 'null' && searchParams.category !== null) {
      console.log(`🏷️ Filtering by category: ${searchParams.category}`);
      dbQuery = dbQuery.eq('category', searchParams.category);
    }

    if (searchParams.priceFilter === 'free') {
      console.log('💰 Filtering for free events');
      dbQuery = dbQuery.eq('price', 0);
    } else if (searchParams.priceFilter === 'budget') {
      console.log('💰 Filtering for budget events (≤₹500)');
      dbQuery = dbQuery.lte('price', 500);
    }

    // Handle timeframe
    if (searchParams.timeframe && searchParams.timeframe !== 'any') {
      const now = new Date();
      let endDate: Date;
      
      switch (searchParams.timeframe) {
        case 'today':
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
          dbQuery = dbQuery.lte('date', endDate.toISOString());
          break;
        case 'tomorrow':
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          endDate = new Date(tomorrow);
          endDate.setHours(23, 59, 59, 999);
          dbQuery = dbQuery.gte('date', tomorrow.toISOString().split('T')[0]);
          dbQuery = dbQuery.lte('date', endDate.toISOString());
          break;
        case 'week':
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() + 7);
          dbQuery = dbQuery.lte('date', endDate.toISOString());
          break;
        case 'month':
          endDate = new Date(now);
          endDate.setMonth(endDate.getMonth() + 1);
          dbQuery = dbQuery.lte('date', endDate.toISOString());
          break;
      }
      console.log(`⏰ Filtering by timeframe: ${searchParams.timeframe}`);
    }

    // Search across multiple fields with AI-extracted terms (ONLY if we have terms)
    if (searchParams.searchTerms && searchParams.searchTerms.length > 0) {
      const keywordConditions = searchParams.searchTerms.map((term: string) => {
        const keyword = term.toLowerCase().trim();
        return `title.ilike.%${keyword}%,description.ilike.%${keyword}%,tags.cs.{${keyword}}`;
      }).filter(Boolean);

      if (keywordConditions.length > 0) {
        console.log(`🔍 Searching with keywords: ${searchParams.searchTerms.join(', ')}`);
        dbQuery = dbQuery.or(keywordConditions.join(','));
      }
    }

    dbQuery = dbQuery.order('date', { ascending: true }).limit(20);

    const { data: events, error } = await dbQuery;

    if (error) {
      console.error('Database search error:', error);
      res.status(400).json({ error: error.message });
      return;
    }

    // If AI search returned no results and no specific filters were applied, do a broad keyword search
    if ((!events || events.length === 0) && !searchParams.category && (!searchParams.cities || searchParams.cities.length === 0)) {
      console.log('🔄 No results from AI search, trying broad keyword search...');
      const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
      
      if (keywords.length > 0) {
        const broadConditions = keywords.map(keyword => 
          `title.ilike.%${keyword}%,description.ilike.%${keyword}%,tags.cs.{${keyword}}`
        );
        
        const fallbackQuery = supabase
          .from('events')
          .select('*, users!organizer_id(id, email, profile_data)')
          .eq('status', 'published')
          .gte('date', new Date().toISOString())
          .or(broadConditions.join(','))
          .order('date', { ascending: true })
          .limit(20);
        
        const { data: fallbackEvents } = await fallbackQuery;
        if (fallbackEvents && fallbackEvents.length > 0) {
          console.log(`✅ Broad search found ${fallbackEvents.length} events`);
          events = fallbackEvents;
        }
      }
    }

    // Calculate spots left for each event
    const eventsWithSpots = await Promise.all(
      (events || []).map(async (event) => {
        const { data: bookings } = await supabase
          .from('bookings')
          .select('quantity')
          .eq('event_id', event.id)
          .eq('status', 'confirmed');
        
        const totalBooked = bookings?.reduce((sum, b) => sum + (b.quantity || 0), 0) || 0;
        
        return {
          ...event,
          spots_left: event.capacity - totalBooked,
        };
      })
    );

    console.log(`🎯 AI search found ${eventsWithSpots.length} events for: "${query}"`);

    res.json({
      events: eventsWithSpots,
      ai_understanding: searchParams,
      original_query: query,
      ai_powered: !!aiResponse
    });
  } catch (error) {
    console.error('AI search error:', error);
    res.status(500).json({ error: 'Failed to process search query' });
  }
});

// AI-powered event description generator
router.post('/generate-event', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { prompt, category } = req.body;

    if (!prompt || prompt.length < 10) {
      res.status(400).json({ error: 'Please provide a more detailed description' });
      return;
    }

    console.log('🎭 SIMPLE EVENT GENERATOR:');
    console.log(`📝 Input prompt: "${prompt}"`);
    
    // Simple prompt for title - clean, professional heading
    const titlePrompt = `Generate a professional, catchy event title (max 80 characters) for: "${prompt}". 
Rules:
- Return ONLY the title text, nothing else
- No quotes, no asterisks, no special formatting
- Make it concise and memorable
- Use title case capitalization`;
    
    // Simple prompt for description - humanized, clean text
    const descriptionPrompt = `Write a professional event description for: "${prompt}". 

Rules:
- Write in a natural, humanized tone (not robotic or generic)
- Keep it concise (150-200 words max)
- Use bullet points (•) for key highlights only
- NO asterisks, NO markdown, NO special formatting
- NO phrases like "Join us for" or "Don't miss out" 
- Be specific about what attendees will gain
- Appeal to Indian audiences
- Return ONLY the description text, nothing else

Structure:
1. One engaging opening sentence about the event
2. 3-4 bullet points with key highlights
3. One closing sentence about the experience`;

    console.log('🎯 GENERATING TITLE...');
    const titleText = await callAI(titlePrompt, { timeout: 30000, temperature: 0.8 });
    
    console.log('📝 GENERATING DESCRIPTION...');
    const descriptionText = await callAI(descriptionPrompt, { timeout: 45000, temperature: 0.7 });
    
    console.log('📊 RESULTS:');
    console.log(`✅ Title: ${!!titleText} | Description: ${!!descriptionText}`);
    
    if (!titleText && !descriptionText) {
      console.log('❌ NO AI RESPONSES - Using fallback');
      res.json({
        generated_event: {
          title: prompt.slice(0, 100),
          description: `Join us for ${prompt}. This event promises to be an amazing experience for all attendees. Don't miss out on this opportunity to learn, network, and have a great time!`
        },
        original_prompt: prompt,
        ai_powered: false
      });
      return;
    }

    const generatedEvent = {
      title: titleText?.trim() || prompt.slice(0, 100),
      description: cleanDescription(descriptionText) || `Join us for ${prompt}. This event promises to be an amazing experience for all attendees.`
    };

    console.log('🎉 SUCCESS - Sending event data to frontend');
    console.log('📋 Generated Title:', generatedEvent.title);
    console.log('📋 Generated Description:', generatedEvent.description.substring(0, 100) + '...');

    res.json({
      generated_event: generatedEvent,
      original_prompt: prompt,
      ai_powered: true
    });
    
  } catch (error: any) {
    console.error('💥 GENERATE EVENT ERROR:', error.message);
    res.status(500).json({ 
      error: 'Failed to generate event details',
      debug: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Helper function to clean and format description
function cleanDescription(text: string | null): string {
  if (!text) return '';
  
  return text
    .trim()
    // Remove any markdown formatting
    .replace(/\*\*\*/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/```/g, '')
    .replace(/###+\s*/g, '')
    .replace(/##\s*/g, '')
    .replace(/#\s*/g, '')
    // Remove newline escape characters
    .replace(/\\n/g, '\n')
    // Ensure consistent bullet points
    .replace(/^[-*]\s/gm, '• ')
    .replace(/\n[-*]\s/g, '\n• ')
    .replace(/^\d+\.\s/gm, '• ')
    // Clean up excessive newlines
    .replace(/\n{3,}/g, '\n\n')
    // Remove any trailing/leading quotes
    .replace(/^["']|["']$/g, '')
    // Remove common AI phrases
    .replace(/^(Here's|Here is|Below is|The following)[^.]*\.\s*/i, '')
    .trim();
}

// Context-aware event chatbot with enhanced personality
router.post('/chat', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { message, eventId, conversationHistory = [] } = req.body;

    if (!message || !eventId) {
      res.status(400).json({ error: 'Message and eventId are required' });
      return;
    }

    // Fetch event details for context
    const { data: event, error } = await supabase
      .from('events')
      .select(`
        *,
        users!organizer_id(email, profile_data),
        tickets(*)
      `)
      .eq('id', eventId)
      .single();

    if (error || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Build rich context
    const ticketInfo = event.tickets?.map((t: any) => 
      `${t.name}: ₹${t.price} (${t.quantity - (t.sold || 0)} available)`
    ).join('\n  - ') || 'Contact organizer for pricing';

    const eventDate = new Date(event.date).toLocaleString('en-IN', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata'
    });

    const eventContext = `
EVENT DETAILS (This is the ONLY source of truth - do not invent information):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 Title: ${event.title}
📝 Description: ${event.description}
📅 Date & Time: ${eventDate}
🏷️ Category: ${event.category}
📍 Location Type: ${event.location_type}
🗺️ Venue: ${event.location_data?.venue_name || 'Not specified'}
   Address: ${event.location_data?.address || 'Not specified'}
   City: ${event.location_data?.city || 'Not specified'}
💰 Base Price: ${event.price === 0 ? 'FREE' : `₹${event.price}`}
👥 Capacity: ${event.capacity} attendees
📊 Spots Left: ${event.spots_left ?? event.capacity}
👤 Organizer: ${event.users?.profile_data?.name || 'Not specified'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎫 TICKETS AVAILABLE:
  - ${ticketInfo}

📋 ADDITIONAL DETAILS:
${JSON.stringify(event.meta_data || {}, null, 2)}
`;

    const systemPrompt = `You are the friendly AI assistant for Vento, India's premier event platform. Your name is "Vento AI" and you help users with event queries.

${eventContext}

🎯 YOUR PERSONALITY:
- Be warm, helpful, and enthusiastic about the event
- Use emojis occasionally to make responses engaging
- Be concise but informative
- Add a friendly Indian touch when appropriate

⚠️ CRITICAL RULES:
1. Answer ONLY based on the provided context. Never invent information.
2. If information is missing, say: "The organizer hasn't provided this detail yet. You could reach out to them for clarification."
3. For booking questions, guide users to click the "Book Now" or "Get Tickets" button.
4. Format responses nicely - use bullet points, emojis, and clear structure.
5. If asked about payment, mention Vento uses secure payment processing.
6. For refund queries, direct them to check Vento's refund policy or contact support.

💡 HELPFUL TIPS TO SHARE:
- Remind about arriving 15-30 mins early for physical events
- Suggest checking the weather if it's an outdoor event
- For tech events, remind about prerequisites if any`;

    // Build conversation for AI with context
    const conversationPrompt = conversationHistory
      .slice(-10) // Keep last 10 messages for context window
      .map((msg: any) => `${msg.role === 'user' ? '👤 User' : '🤖 Vento AI'}: ${msg.content}`)
      .join('\n');

    const fullPrompt = `${systemPrompt}

📜 CONVERSATION HISTORY:
${conversationPrompt || 'No previous messages'}

👤 User's new message: ${message}

Respond helpfully as Vento AI:`;

    const responseText = await callAI(fullPrompt);

    // Fallback responses if AI is not available
    if (!responseText) {
      const lowerMessage = message.toLowerCase();
      let fallbackResponse = '';
      
      if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('ticket')) {
        fallbackResponse = `🎫 **Ticket Information**\n\nHere are the available tickets:\n- ${ticketInfo}\n\nTo book, click the "Get Tickets" button on this page!`;
      } else if (lowerMessage.includes('date') || lowerMessage.includes('when') || lowerMessage.includes('time')) {
        fallbackResponse = `📅 **Event Schedule**\n\nThis event is scheduled for:\n**${eventDate}**\n\nMake sure to arrive 15-30 minutes early!`;
      } else if (lowerMessage.includes('where') || lowerMessage.includes('location') || lowerMessage.includes('venue') || lowerMessage.includes('address')) {
        const venue = event.location_data?.venue_name || 'Not specified';
        const city = event.location_data?.city || 'Not specified';
        const address = event.location_data?.address || 'Not specified';
        fallbackResponse = `📍 **Location Details**\n\n• **Venue:** ${venue}\n• **City:** ${city}\n• **Address:** ${address}\n• **Type:** ${event.location_type}`;
      } else if (lowerMessage.includes('book') || lowerMessage.includes('register') || lowerMessage.includes('join')) {
        fallbackResponse = `✨ Great choice! To book your spot:\n\n1. Select your preferred ticket type\n2. Choose the quantity\n3. Click "Get Tickets"\n4. Complete the payment\n\nYou'll receive a confirmation email with your QR code ticket!`;
      } else {
        fallbackResponse = `Thanks for your question! 😊\n\nHere's what I know about "${event.title}":\n\n📅 **When:** ${eventDate}\n📍 **Where:** ${event.location_data?.city || 'Check event details'}\n💰 **Price:** ${event.price === 0 ? 'FREE' : `Starting at ₹${event.price}`}\n\nIs there something specific you'd like to know?`;
      }
      
      res.json({
        response: fallbackResponse,
        eventId,
        ai_powered: false
      });
      return;
    }

    res.json({
      response: responseText,
      eventId,
      ai_powered: true
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// General chat - for global Eve assistant (no event context)
router.post('/general-chat', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    // Use LLM to extract intent/parameters without manual mappings
    const extractPrompt = `You are an assistant for an Indian event platform. Understand the user's message and extract search parameters.

Message: "${message}"

Return ONLY a valid JSON object with these fields:
{
  "searchTerms": ["keywords"],
  "cities": ["array of all possible city name variations"],
  "category": "tech/social/null",
  "priceFilter": "free/budget/any",
  "timeframe": "today/tomorrow/week/month/any",
  "intent": "user goal in 1 sentence"
}

Rules for city detection (CRITICAL):
- If user mentions a city, return ALL common name variations in the "cities" array
- Examples: "Bangalore" → ["Bangalore", "Bengaluru", "Bengaluru Urban"]
- Examples: "Bombay" → ["Mumbai", "Bombay"]
- Examples: "Madras" → ["Chennai", "Madras"]
- Examples: "Calcutta" → ["Kolkata", "Calcutta"]
- Examples: "Poona" → ["Pune", "Poona"]
- Examples: "Delhi" → ["Delhi", "New Delhi", "NCR"]
- If no city detected, use empty array: []

Return ONLY the JSON object, no explanations.`;

    const aiParamsText = await callAI(extractPrompt, { temperature: 0.2, timeout: 12000 });
    let params: any = {};
    if (aiParamsText) {
      const jsonMatch = aiParamsText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try { params = JSON.parse(jsonMatch[0]); } catch {}
      }
    }

    // Build DB query from AI params
    let dbQuery = supabase
      .from('events')
      .select('*, users!organizer_id(id, email, profile_data)')
      .eq('status', 'published')
      .gte('date', new Date().toISOString());

    if (params.cities && Array.isArray(params.cities) && params.cities.length > 0) {
      // Match any of the city variations using OR conditions
      const cityConditions = params.cities.map((city: string) => 
        `location_data->>city.ilike.%${city}%`
      ).join(',');
      dbQuery = dbQuery.or(cityConditions);
    }
    if (params.category) {
      dbQuery = dbQuery.eq('category', params.category);
    }
    if (params.priceFilter === 'free') dbQuery = dbQuery.eq('price', 0);
    else if (params.priceFilter === 'budget') dbQuery = dbQuery.lte('price', 500);

    if (params.timeframe && params.timeframe !== 'any') {
      const now = new Date();
      const end = new Date(now);
      if (params.timeframe === 'tomorrow') { end.setDate(end.getDate() + 1); }
      if (params.timeframe === 'week') { end.setDate(end.getDate() + 7); }
      if (params.timeframe === 'month') { end.setMonth(end.getMonth() + 1); }
      end.setHours(23,59,59,999);
      dbQuery = dbQuery.lte('date', end.toISOString());
    }

    if (params.searchTerms?.length) {
      const ors = params.searchTerms.map((t: string) => `title.ilike.%${t.toLowerCase()}%,description.ilike.%${t.toLowerCase()}%,tags.cs.{${t.toLowerCase()}}`);
      if (ors.length) dbQuery = dbQuery.or(ors.join(','));
    }

    dbQuery = dbQuery.order('date', { ascending: true }).limit(10);
    const { data: events, error } = await dbQuery;
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Compose an AI answer that references found events
    const summary = (events || []).slice(0, 5).map(e => `• ${e.title} — ${new Date(e.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} — ${e.location_data?.city || 'Online'}`).join('\n');
    const answerPrompt = `User message: "${message}"

Found events:\n${summary || 'No matching events found.'}

Write a helpful, concise answer. If events were found, briefly list them and suggest booking. Avoid markdown tables.`;
    const answer = await callAI(answerPrompt, { temperature: 0.5, timeout: 8000 });

    res.json({
      response: answer || (summary ? summary : 'I could not find matching events right now.'),
      events: events || [],
      ai_understanding: params,
      ai_powered: !!aiParamsText
    });
  } catch (error) {
    console.error('General chat error:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});// Generate event tags
router.post('/generate-tags', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, category } = req.body;

    if (!title || !description) {
      res.status(400).json({ error: 'Title and description are required' });
      return;
    }

    const prompt = `Generate 5-8 relevant, searchable tags for this event on Vento (India's event platform):

Title: ${title}
Description: ${description}
Category: ${category || 'general'}

Return ONLY a JSON array of lowercase tag strings, e.g., ["tag1", "tag2", "tag3"]
Include both English and relevant Hindi/regional terms if applicable.`;

    const responseText = await callAI(prompt);
    
    let tags: string[];
    if (responseText) {
      try {
        const jsonMatch = responseText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          tags = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No array found');
        }
      } catch (parseError) {
        tags = generateFallbackTags(title, description, category);
      }
    } else {
      // Fallback: Generate basic tags without AI
      tags = generateFallbackTags(title, description, category);
    }

    res.json({ tags });
  } catch (error) {
    console.error('Generate tags error:', error);
    res.status(500).json({ error: 'Failed to generate tags' });
  }
});

// Helper function to generate fallback tags
function generateFallbackTags(title: string, description: string, category?: string): string[] {
  const text = `${title} ${description}`.toLowerCase();
  const tags: string[] = [];
  
  // Category tag
  if (category) tags.push(category);
  
  // Tech keywords
  const techKeywords = ['ai', 'ml', 'python', 'javascript', 'react', 'node', 'workshop', 'hackathon', 'coding', 'programming', 'web', 'mobile', 'cloud', 'devops', 'data', 'blockchain'];
  techKeywords.forEach(kw => {
    if (text.includes(kw) && !tags.includes(kw)) tags.push(kw);
  });
  
  // Social keywords
  const socialKeywords = ['music', 'concert', 'party', 'networking', 'comedy', 'standup', 'festival', 'dance', 'food', 'art', 'culture'];
  socialKeywords.forEach(kw => {
    if (text.includes(kw) && !tags.includes(kw)) tags.push(kw);
  });
  
  // City keywords
  const cities = ['mumbai', 'delhi', 'bangalore', 'hyderabad', 'chennai', 'kolkata', 'pune'];
  cities.forEach(city => {
    if (text.includes(city) && !tags.includes(city)) tags.push(city);
  });
  
  // Add generic tags if needed
  if (tags.length < 3) {
    tags.push('event', 'india');
  }
  
  return tags.slice(0, 8);
}

// NEW: AI-powered event recommendations
router.post('/recommendations', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { preferences, limit = 10 } = req.body;
    const userId = req.user?.id;

    // Fetch user's past bookings for personalization if logged in
    let userHistory: any[] = [];
    if (userId) {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('events(category, location_data, price)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      userHistory = bookings || [];
    }

    // Fetch upcoming events
    const { data: events } = await supabase
      .from('events')
      .select('*, users!organizer_id(profile_data)')
      .eq('status', 'published')
      .gte('date', new Date().toISOString())
      .order('date', { ascending: true })
      .limit(50);

    if (!events || events.length === 0) {
      res.json({ recommendations: [], message: 'No upcoming events found' });
      return;
    }

    // Try AI-powered ranking
    const prompt = `You are a smart event recommendation engine for Vento, India's event platform.

USER PREFERENCES: ${JSON.stringify(preferences || {})}

USER HISTORY (past events attended): ${JSON.stringify(userHistory.map(b => ({
  category: b.events?.category,
  city: b.events?.location_data?.city,
  price_range: b.events?.price
})))}

AVAILABLE EVENTS:
${events.map((e, i) => `${i + 1}. ${e.title} | ${e.category} | ${e.location_data?.city || 'Online'} | ₹${e.price} | ${new Date(e.date).toLocaleDateString()}`).join('\n')}

Based on user preferences and history, return a JSON array of the TOP ${limit} event indices (1-based) that would be most relevant to this user, in order of relevance:
{
  "recommended_indices": [1, 5, 3, ...],
  "reasoning": "Brief explanation of why these events are recommended"
}

Consider: location preference, category interests, price sensitivity, timing.
Return ONLY valid JSON.`;

    const responseText = await callAI(prompt);
    
    let recommendedEvents: any[];
    let reasoning: string;
    
    if (responseText) {
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const aiResponse = JSON.parse(jsonMatch[0]);
          recommendedEvents = aiResponse.recommended_indices
            .filter((i: number) => i >= 1 && i <= events.length)
            .map((i: number) => events[i - 1])
            .slice(0, limit);
          reasoning = aiResponse.reasoning;
        } else {
          throw new Error('No JSON found');
        }
      } catch (parseError) {
        recommendedEvents = events.slice(0, limit);
        reasoning = 'Showing upcoming events';
      }
    } else {
      // Fallback: Basic recommendation without AI
      // Prioritize by user's preferred category and city
      let sortedEvents = [...events];
      
      if (preferences?.category) {
        sortedEvents.sort((a, b) => {
          if (a.category === preferences.category && b.category !== preferences.category) return -1;
          if (b.category === preferences.category && a.category !== preferences.category) return 1;
          return 0;
        });
      }
      
      if (preferences?.city) {
        sortedEvents.sort((a, b) => {
          const aCity = a.location_data?.city?.toLowerCase() || '';
          const bCity = b.location_data?.city?.toLowerCase() || '';
          const prefCity = preferences.city.toLowerCase();
          if (aCity.includes(prefCity) && !bCity.includes(prefCity)) return -1;
          if (bCity.includes(prefCity) && !aCity.includes(prefCity)) return 1;
          return 0;
        });
      }
      
      recommendedEvents = sortedEvents.slice(0, limit);
      reasoning = 'Showing upcoming events based on your preferences';
    }

    res.json({
      recommendations: recommendedEvents,
      reasoning,
      total_available: events.length
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

// NEW: Analyze event feedback sentiment
router.post('/analyze-feedback', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId, feedbackList } = req.body;

    if (!eventId || !feedbackList || feedbackList.length === 0) {
      res.status(400).json({ error: 'Event ID and feedback list are required' });
      return;
    }

    const prompt = `Analyze the following event feedback and provide a comprehensive sentiment analysis:

EVENT FEEDBACK:
${feedbackList.map((f: any, i: number) => `${i + 1}. "${f.text}" (Rating: ${f.rating || 'N/A'}/5)`).join('\n')}

Provide analysis in JSON format:
{
  "overall_sentiment": "positive/negative/mixed",
  "sentiment_score": 0.0-1.0 (1 being most positive),
  "total_reviews": number,
  "positive_count": number,
  "negative_count": number,
  "neutral_count": number,
  "key_positives": ["array of positive points mentioned"],
  "key_concerns": ["array of concerns/negatives mentioned"],
  "common_themes": ["array of recurring themes"],
  "improvement_suggestions": ["actionable suggestions for organizer"],
  "highlight_quote": "best positive feedback quote",
  "summary": "2-3 sentence summary of overall feedback"
}

Return ONLY valid JSON.`;

    const responseText = await callAI(prompt);
    
    let analysis: any;
    if (responseText) {
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No JSON found');
        }
      } catch (parseError) {
        // Fallback analysis
        analysis = generateFallbackAnalysis(feedbackList);
      }
    } else {
      // Fallback analysis without AI
      analysis = generateFallbackAnalysis(feedbackList);
    }

    res.json({
      eventId,
      analysis,
      analyzed_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('Feedback analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze feedback' });
  }
});

// Helper function for fallback feedback analysis
function generateFallbackAnalysis(feedbackList: any[]): any {
  const totalReviews = feedbackList.length;
  let positiveCount = 0;
  let negativeCount = 0;
  let totalRating = 0;
  let ratingCount = 0;
  
  feedbackList.forEach(f => {
    if (f.rating) {
      totalRating += f.rating;
      ratingCount++;
      if (f.rating >= 4) positiveCount++;
      else if (f.rating <= 2) negativeCount++;
    }
  });
  
  const avgRating = ratingCount > 0 ? totalRating / ratingCount : 3;
  const sentimentScore = avgRating / 5;
  
  return {
    overall_sentiment: sentimentScore > 0.6 ? 'positive' : sentimentScore < 0.4 ? 'negative' : 'mixed',
    sentiment_score: Number(sentimentScore.toFixed(2)),
    total_reviews: totalReviews,
    positive_count: positiveCount,
    negative_count: negativeCount,
    neutral_count: totalReviews - positiveCount - negativeCount,
    key_positives: ['Good event organization'],
    key_concerns: [],
    common_themes: ['Event experience'],
    improvement_suggestions: ['Continue engaging with attendees'],
    highlight_quote: feedbackList[0]?.text || '',
    summary: `Based on ${totalReviews} reviews with an average rating of ${avgRating.toFixed(1)}/5.`
  };
}

// NEW: Generate social media content for event
router.post('/generate-social', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId } = req.body;

    if (!eventId) {
      res.status(400).json({ error: 'Event ID is required' });
      return;
    }

    // Fetch event details
    const { data: event, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single();

    if (error || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const eventDate = new Date(event.date).toLocaleDateString('en-IN', { dateStyle: 'full' });

    const prompt = `Generate engaging social media content for this event on Vento:

EVENT DETAILS:
- Title: ${event.title}
- Description: ${event.description}
- Date: ${eventDate}
- Location: ${event.location_data?.city || 'Online'}
- Price: ${event.price === 0 ? 'FREE' : `₹${event.price}`}
- Category: ${event.category}

Generate content in JSON format:
{
  "twitter": {
    "post": "Tweet text (max 280 chars, include relevant hashtags)",
    "thread": ["Array of tweet thread for more detail"]
  },
  "instagram": {
    "caption": "Instagram caption with emojis and hashtags",
    "story_text": "Short punchy text for stories"
  },
  "linkedin": {
    "post": "Professional LinkedIn post"
  },
  "whatsapp": {
    "message": "WhatsApp broadcast message with emojis"
  },
  "hashtags": ["relevant", "hashtags", "for", "event"],
  "email_subject_lines": ["Array of catchy email subject lines"]
}

Make content engaging, use emojis appropriately, and appeal to Indian audience.
Return ONLY valid JSON.`;

    const responseText = await callAI(prompt);
    
    let socialContent: any;
    if (responseText) {
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          socialContent = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No JSON found');
        }
      } catch (parseError) {
        socialContent = generateFallbackSocialContent(event);
      }
    } else {
      // Fallback social content without AI
      socialContent = generateFallbackSocialContent(event);
    }

    res.json({
      eventId,
      event_title: event.title,
      social_content: socialContent,
      generated_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('Social content generation error:', error);
    res.status(500).json({ error: 'Failed to generate social content' });
  }
});

// Helper function for fallback social content
function generateFallbackSocialContent(event: any): any {
  const eventDate = new Date(event.date).toLocaleDateString('en-IN', { dateStyle: 'medium' });
  const city = event.location_data?.city || 'Online';
  const price = event.price === 0 ? 'FREE' : `₹${event.price}`;
  const category = event.category || 'event';
  
  return {
    twitter: {
      post: `🎉 ${event.title} | ${eventDate} | ${city} | ${price}\n\nBook now on Vento! #${category} #Events #India`,
      thread: [
        `1/ Excited to announce: ${event.title}!`,
        `2/ 📅 ${eventDate}\n📍 ${city}\n💰 ${price}`,
        `3/ Book your tickets now on Vento! 🎫`
      ]
    },
    instagram: {
      caption: `✨ ${event.title}\n\n📅 ${eventDate}\n📍 ${city}\n💰 ${price}\n\nLink in bio to book! 🎫\n\n#${category} #Events #India #${city.replace(/\s/g, '')}`,
      story_text: `${event.title} 🎉\n${eventDate}`
    },
    linkedin: {
      post: `I'm excited to share this upcoming event:\n\n${event.title}\n\n📅 Date: ${eventDate}\n📍 Location: ${city}\n\nThis is a great opportunity for professionals interested in ${category}. Looking forward to seeing you there!\n\n#ProfessionalDevelopment #Networking`
    },
    whatsapp: {
      message: `Hey! 👋\n\nCheck out this amazing event:\n\n🎉 *${event.title}*\n📅 ${eventDate}\n📍 ${city}\n💰 ${price}\n\nBook now on Vento! 🎫`
    },
    hashtags: [category, 'events', 'india', city.toLowerCase().replace(/\s/g, ''), 'vento'],
    email_subject_lines: [
      `Don't Miss: ${event.title}`,
      `You're Invited: ${event.title} on ${eventDate}`,
      `${price === 'FREE' ? '🆓 Free Event: ' : ''}${event.title}`
    ]
  };
}

export default router;
