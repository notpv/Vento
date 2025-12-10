import { Router, Request, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { authMiddleware, optionalAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Get all events (public)
router.get('/', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      category, 
      city, 
      date_from, 
      date_to, 
      price_min, 
      price_max,
      search,
      page = '1',
      limit = '12',
      status = 'published'
    } = req.query;

    let query = supabaseAdmin
      .from('events')
      .select('*, users!organizer_id(id, email, profile_data)', { count: 'exact' })
      .eq('status', status as string)
      .gte('date', new Date().toISOString()); // Only show future events

    // Apply filters
    if (category) {
      query = query.eq('category', category as string);
    }
    if (city) {
      query = query.ilike('location_data->>city', `%${city}%`);
    }
    if (date_from) {
      query = query.gte('date', date_from as string);
    }
    if (date_to) {
      query = query.lte('date', date_to as string);
    }
    if (price_min) {
      query = query.gte('price', parseFloat(price_min as string));
    }
    if (price_max) {
      query = query.lte('price', parseFloat(price_max as string));
    }
    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Pagination
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    query = query
      .order('date', { ascending: true })
      .range(offset, offset + limitNum - 1);

    const { data, error, count } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Calculate spots_left for each event by summing booking quantities
    const eventsWithSpots = await Promise.all(
      (data || []).map(async (event) => {
        // Get sum of all quantities from confirmed bookings
        const { data: bookings } = await supabaseAdmin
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

    res.json({
      events: eventsWithSpots,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count,
        totalPages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// Get organizer's events - MUST be before /:id route to avoid matching "organizer" as an ID
router.get('/organizer/my-events', authMiddleware, requireRole('organizer', 'admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { data: events, error } = await supabaseAdmin
      .from('events')
      .select('*, tickets(*)')
      .eq('organizer_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Get booking stats for each event
    const eventsWithStats = await Promise.all(
      events.map(async (event) => {
        // Get all confirmed bookings for this event
        const { data: bookings } = await supabaseAdmin
          .from('bookings')
          .select('quantity, total_amount')
          .eq('event_id', event.id)
          .eq('status', 'confirmed');

        const bookingsCount = bookings?.length || 0;
        const ticketsSold = bookings?.reduce((sum, b) => sum + (b.quantity || 0), 0) || 0;
        const revenue = bookings?.reduce((sum, b) => sum + (b.total_amount || 0), 0) || 0;

        // Extract city from location_data for frontend compatibility
        const city = event.location_data?.city || '';

        return {
          ...event,
          city, // Add city at top level for dashboard display
          total_bookings: bookingsCount,
          bookings_count: bookingsCount,
          tickets_sold: ticketsSold,
          revenue: revenue,
          spots_left: event.capacity - ticketsSold,
        };
      })
    );

    res.json({ events: eventsWithStats });
  } catch (error) {
    console.error('Get organizer events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// Get single event by ID (public)
router.get('/:id', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    console.log('🔍 Fetching event by ID:', id);

    const { data: event, error } = await supabaseAdmin
      .from('events')
      .select(`
        *,
        users!organizer_id(id, email, profile_data),
        tickets(*)
      `)
      .eq('id', id)
      .single();
    
    console.log('🔍 Event fetch result:', event ? `Found: ${event.title}` : 'Not found', error?.message || '');

    if (error || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Get total booked quantity
    const { data: bookings } = await supabaseAdmin
      .from('bookings')
      .select('quantity')
      .eq('event_id', id)
      .eq('status', 'confirmed');

    const totalBooked = bookings?.reduce((sum, b) => sum + (b.quantity || 0), 0) || 0;

    res.json({
      event: {
        ...event,
        booked_count: totalBooked,
        spots_left: event.capacity - totalBooked,
      },
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});

// Create new event (organizer/admin only)
router.post('/', authMiddleware, requireRole('organizer', 'admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    // Extract tickets from request body - they go to a separate table
    const { tickets: ticketsData, ...eventFields } = req.body;
    
    // Calculate price from tickets if not provided
    let eventPrice = eventFields.price;
    if (eventPrice === undefined && ticketsData && ticketsData.length > 0) {
      eventPrice = Math.min(...ticketsData.map((t: any) => t.price || 0));
    }
    
    const eventData = {
      ...eventFields,
      price: eventPrice || 0,
      organizer_id: req.user!.id,
      status: req.body.status || 'draft',
    };

    // Use supabaseAdmin to bypass RLS (we've already verified role in middleware)
    const { data: event, error } = await supabaseAdmin
      .from('events')
      .insert(eventData)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Create default ticket types if not provided
    if (!ticketsData || ticketsData.length === 0) {
      await supabaseAdmin.from('tickets').insert([
        {
          event_id: event.id,
          type: 'general',
          name: 'General Admission',
          price: event.price,
          quantity: event.capacity,
        },
      ]);
    } else {
      const tickets = ticketsData.map((ticket: any) => ({
        ...ticket,
        event_id: event.id,
      }));
      await supabaseAdmin.from('tickets').insert(tickets);
    }

    res.status(201).json({ event });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// Update event
router.patch('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    console.log('📝 Update event request:', { id, body: req.body });

    // Check ownership using supabaseAdmin
    const { data: existingEvent } = await supabaseAdmin
      .from('events')
      .select('organizer_id')
      .eq('id', id)
      .single();

    if (!existingEvent) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (existingEvent.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to update this event' });
      return;
    }

    // Extract tickets from request body - they go to a separate table
    const { tickets: ticketsData, ...eventFields } = req.body;

    // Use supabaseAdmin to bypass RLS
    const { data: event, error } = await supabaseAdmin
      .from('events')
      .update({
        ...eventFields,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    console.log('📝 Update result:', { event: event ? { id: event.id, price: event.price, status: event.status } : null, error });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Update tickets if provided
    if (ticketsData && Array.isArray(ticketsData)) {
      // Delete existing tickets
      await supabaseAdmin.from('tickets').delete().eq('event_id', id);

      // Insert new tickets
      if (ticketsData.length > 0) {
        const tickets = ticketsData.map((ticket: any) => ({
          event_id: id,
          ...ticket
        }));
        await supabaseAdmin.from('tickets').insert(tickets);
      }
    }

    res.json({ event });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// Delete event
router.delete('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check ownership
    const { data: existingEvent } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', id)
      .single();

    if (!existingEvent) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (existingEvent.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to delete this event' });
      return;
    }

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// Get event analytics
router.get('/:id/analytics', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check ownership
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id, capacity, price')
      .eq('id', id)
      .single();

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to view analytics' });
      return;
    }

    // Get bookings
    const { data: bookings, count } = await supabase
      .from('bookings')
      .select('*, tickets(type, price)', { count: 'exact' })
      .eq('event_id', id)
      .eq('status', 'confirmed');

    const totalRevenue = bookings?.reduce((sum, b) => sum + b.total_amount, 0) || 0;
    const ticketBreakdown = bookings?.reduce((acc: any, b) => {
      const type = b.tickets?.type || 'general';
      acc[type] = (acc[type] || 0) + b.quantity;
      return acc;
    }, {});

    res.json({
      analytics: {
        total_bookings: count || 0,
        total_revenue: totalRevenue,
        capacity: event.capacity,
        occupancy_rate: ((count || 0) / event.capacity) * 100,
        ticket_breakdown: ticketBreakdown,
      },
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

export default router;
