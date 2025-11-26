import { Router, Request, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
import geminiModel from '../config/gemini.js';

const router = Router();

// AI-powered natural language search
router.post('/search', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { query } = req.body;

    if (!query || query.length < 3) {
      res.status(400).json({ error: 'Query must be at least 3 characters' });
      return;
    }

    // Use Gemini to parse natural language query
    const prompt = `You are a search query parser for an event management platform. Parse the following natural language search query into structured JSON filters.

User query: "${query}"

Return ONLY valid JSON with these optional fields:
{
  "city": "string or null",
  "category": "tech or social or null",
  "price_max": "number or null",
  "price_min": "number or null",
  "date_from": "ISO date string or null",
  "date_to": "ISO date string or null",
  "keywords": ["array of search keywords"],
  "location_type": "physical or virtual or hybrid or null"
}

Today's date is ${new Date().toISOString().split('T')[0]}.
If user mentions "this month", calculate appropriate date range.
If user mentions "cheap" or "affordable", set price_max to 1000.
If user mentions "free", set price_max to 0.

Return ONLY the JSON object, no explanation.`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();
    
    // Parse JSON from response
    let filters: any;
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        filters = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch (parseError) {
      // Fallback to simple keyword search
      filters = { keywords: query.split(' ') };
    }

    // Build Supabase query based on parsed filters
    let dbQuery = supabase
      .from('events')
      .select('*, users!organizer_id(email, profile_data)')
      .eq('status', 'published');

    if (filters.category) {
      dbQuery = dbQuery.eq('category', filters.category);
    }
    if (filters.city) {
      dbQuery = dbQuery.ilike('location_data->>city', `%${filters.city}%`);
    }
    if (filters.price_max !== null && filters.price_max !== undefined) {
      dbQuery = dbQuery.lte('price', filters.price_max);
    }
    if (filters.price_min !== null && filters.price_min !== undefined) {
      dbQuery = dbQuery.gte('price', filters.price_min);
    }
    if (filters.date_from) {
      dbQuery = dbQuery.gte('date', filters.date_from);
    }
    if (filters.date_to) {
      dbQuery = dbQuery.lte('date', filters.date_to);
    }
    if (filters.location_type) {
      dbQuery = dbQuery.eq('location_type', filters.location_type);
    }
    if (filters.keywords && filters.keywords.length > 0) {
      const keywordSearch = filters.keywords.join(' ');
      dbQuery = dbQuery.or(`title.ilike.%${keywordSearch}%,description.ilike.%${keywordSearch}%`);
    }

    dbQuery = dbQuery.order('date', { ascending: true }).limit(20);

    const { data: events, error } = await dbQuery;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      events,
      parsed_filters: filters,
      original_query: query,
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

    const systemPrompt = `You are an expert event planner and copywriter. Generate compelling event details based on the user's brief description.

User's idea: "${prompt}"
Category hint: ${category || 'auto-detect'}

Generate a JSON response with:
{
  "title": "Catchy, concise event title (max 100 chars)",
  "description": "Detailed, engaging description (200-500 words) with proper formatting. Include what attendees will learn/experience, who should attend, and what to expect.",
  "category": "tech or social",
  "suggested_tags": ["array", "of", "relevant", "tags"],
  "agenda": [
    {"time": "HH:MM", "title": "Session title", "description": "Brief description"}
  ],
  "meta_data": {
    // For tech events:
    "prerequisites": ["if applicable"],
    "tech_stack": ["if applicable"],
    "laptop_required": true/false,
    "difficulty_level": "beginner/intermediate/advanced"
    // For social events:
    "dress_code": "if applicable",
    "age_limit": number or null,
    "music_genre": "if applicable",
    "food_included": true/false
  },
  "suggested_price_range": {"min": number, "max": number},
  "suggested_capacity": number,
  "suggested_duration_hours": number
}

Be creative, professional, and ensure the content is engaging. Return ONLY valid JSON.`;

    const result = await geminiModel.generateContent(systemPrompt);
    const responseText = result.response.text();
    
    // Parse JSON from response
    let eventData: any;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        eventData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch (parseError) {
      res.status(500).json({ error: 'Failed to generate event details. Please try again.' });
      return;
    }

    res.json({
      generated_event: eventData,
      original_prompt: prompt,
    });
  } catch (error) {
    console.error('Generate event error:', error);
    res.status(500).json({ error: 'Failed to generate event details' });
  }
});

// Context-aware event chatbot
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

    // Build context-aware prompt
    const eventContext = `
EVENT DETAILS (This is the ONLY source of truth - do not invent information):
- Title: ${event.title}
- Description: ${event.description}
- Date: ${new Date(event.date).toLocaleString()}
- Category: ${event.category}
- Location Type: ${event.location_type}
- Location: ${JSON.stringify(event.location_data)}
- Price: ${event.price === 0 ? 'Free' : `₹${event.price}`}
- Capacity: ${event.capacity}
- Organizer: ${event.users?.profile_data?.name || event.users?.email || 'Not specified'}
- Additional Details: ${JSON.stringify(event.meta_data || {})}
- Available Tickets: ${event.tickets?.map((t: any) => `${t.name} - ₹${t.price}`).join(', ') || 'Not specified'}
`;

    const systemPrompt = `You are a helpful event assistant for VENTO, an event management platform. You MUST answer questions ONLY based on the provided event context. If information is not available in the context, explicitly state "The organizer hasn't specified this information."

${eventContext}

IMPORTANT RULES:
1. Answer ONLY based on the provided context. Do not invent facts.
2. Be helpful, friendly, and concise.
3. If asked about something not in the context, say "I don't have that information. You might want to contact the organizer."
4. Format responses nicely with bullet points when listing multiple items.
5. If asked about booking/tickets, guide users to the booking section.`;

    // Build conversation for Gemini
    const conversationPrompt = conversationHistory
      .map((msg: any) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n');

    const fullPrompt = `${systemPrompt}

Previous conversation:
${conversationPrompt}

User: ${message}

Respond helpfully based on the event context:`;

    const result = await geminiModel.generateContent(fullPrompt);
    const responseText = result.response.text();

    res.json({
      response: responseText,
      eventId,
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Generate event tags
router.post('/generate-tags', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, category } = req.body;

    if (!title || !description) {
      res.status(400).json({ error: 'Title and description are required' });
      return;
    }

    const prompt = `Generate 5-8 relevant, searchable tags for this event:

Title: ${title}
Description: ${description}
Category: ${category || 'general'}

Return ONLY a JSON array of lowercase tag strings, e.g., ["tag1", "tag2", "tag3"]`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();
    
    let tags: string[];
    try {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        tags = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No array found');
      }
    } catch (parseError) {
      tags = ['event', category || 'general'];
    }

    res.json({ tags });
  } catch (error) {
    console.error('Generate tags error:', error);
    res.status(500).json({ error: 'Failed to generate tags' });
  }
});

export default router;
