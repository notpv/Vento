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

    let query = supabase
      .from('events')
      .select('*, users!organizer_id(email, profile_data)', { count: 'exact' })
      .eq('status', status as string);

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

    res.json({
      events: data,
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

// Get single event by ID (public)
router.get('/:id', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: event, error } = await supabase
      .from('events')
      .select(`
        *,
        users!organizer_id(id, email, profile_data),
        tickets(*)
      `)
      .eq('id', id)
      .single();

    if (error || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Get booking count
    const { count: bookingCount } = await supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', id)
      .eq('status', 'confirmed');

    res.json({
      event: {
        ...event,
        booked_count: bookingCount || 0,
        spots_left: event.capacity - (bookingCount || 0),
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
    const eventData = {
      ...req.body,
      organizer_id: req.user!.id,
      status: req.body.status || 'draft',
    };

    const { data: event, error } = await supabase
      .from('events')
      .insert(eventData)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Create default ticket types if not provided
    if (!req.body.tickets) {
      await supabase.from('tickets').insert([
        {
          event_id: event.id,
          type: 'general',
          name: 'General Admission',
          price: event.price,
          quantity: event.capacity,
        },
      ]);
    } else {
      const tickets = req.body.tickets.map((ticket: any) => ({
        ...ticket,
        event_id: event.id,
      }));
      await supabase.from('tickets').insert(tickets);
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
      res.status(403).json({ error: 'Not authorized to update this event' });
      return;
    }

    const { data: event, error } = await supabase
      .from('events')
      .update({
        ...req.body,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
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

// Get organizer's events
router.get('/organizer/my-events', authMiddleware, requireRole('organizer', 'admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { data: events, error } = await supabase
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
        const { count } = await supabase
          .from('bookings')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', event.id)
          .eq('status', 'confirmed');

        return {
          ...event,
          total_bookings: count || 0,
        };
      })
    );

    res.json({ events: eventsWithStats });
  } catch (error) {
    console.error('Get organizer events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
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
