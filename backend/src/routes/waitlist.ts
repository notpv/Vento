import { Router, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Join waitlist for an event
router.post('/join', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { event_id, ticket_id, quantity = 1, notes } = req.body;

    if (!event_id) {
      res.status(400).json({ error: 'Event ID is required' });
      return;
    }

    // Check if event exists
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('id, title, capacity, spots_left')
      .eq('id', event_id)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Check if event is full (waitlist only makes sense for full events or specific tickets)
    // For now, we allow joining waitlist anytime for flexibility

    // Check if user is already on waitlist
    const { data: existingEntry } = await supabaseAdmin
      .from('waitlist')
      .select('id')
      .eq('user_id', userId)
      .eq('event_id', event_id)
      .single();

    if (existingEntry) {
      res.status(400).json({ error: 'You are already on the waitlist for this event' });
      return;
    }

    // Check if user already has a booking
    const { data: existingBooking } = await supabaseAdmin
      .from('bookings')
      .select('id')
      .eq('user_id', userId)
      .eq('event_id', event_id)
      .eq('status', 'confirmed')
      .single();

    if (existingBooking) {
      res.status(400).json({ error: 'You already have a ticket for this event' });
      return;
    }

    // Get current position in waitlist
    const { count } = await supabaseAdmin
      .from('waitlist')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', event_id)
      .eq('status', 'waiting');

    const position = (count || 0) + 1;

    // Add to waitlist
    const { data: waitlistEntry, error } = await supabaseAdmin
      .from('waitlist')
      .insert({
        user_id: userId,
        event_id,
        ticket_id: ticket_id || null,
        quantity,
        position,
        status: 'waiting',
        notes: notes || null,
      })
      .select('*, events(title)')
      .single();

    if (error) {
      console.error('Join waitlist error:', error);
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({
      message: 'Successfully joined the waitlist',
      waitlist_entry: waitlistEntry,
      position,
    });
  } catch (error) {
    console.error('Join waitlist error:', error);
    res.status(500).json({ error: 'Failed to join waitlist' });
  }
});

// Leave waitlist
router.delete('/leave/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { eventId } = req.params;

    const { data: entry, error: findError } = await supabaseAdmin
      .from('waitlist')
      .select('id, position')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single();

    if (findError || !entry) {
      res.status(404).json({ error: 'You are not on the waitlist for this event' });
      return;
    }

    // Remove from waitlist
    const { error } = await supabaseAdmin
      .from('waitlist')
      .delete()
      .eq('id', entry.id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Update positions for remaining waitlist entries
    await supabaseAdmin.rpc('reorder_waitlist_positions', {
      p_event_id: eventId,
      p_removed_position: entry.position,
    });

    res.json({ message: 'Successfully left the waitlist' });
  } catch (error) {
    console.error('Leave waitlist error:', error);
    res.status(500).json({ error: 'Failed to leave waitlist' });
  }
});

// Get user's waitlist status for an event
router.get('/status/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { eventId } = req.params;

    const { data: entry, error } = await supabaseAdmin
      .from('waitlist')
      .select('*, events(title, date, location_data)')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single();

    if (error && error.code !== 'PGRST116') {
      res.status(400).json({ error: error.message });
      return;
    }

    if (!entry) {
      res.json({ on_waitlist: false });
      return;
    }

    // Get current position (in case others left)
    const { count } = await supabaseAdmin
      .from('waitlist')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('status', 'waiting')
      .lt('created_at', entry.created_at);

    res.json({
      on_waitlist: true,
      position: (count || 0) + 1,
      entry,
    });
  } catch (error) {
    console.error('Get waitlist status error:', error);
    res.status(500).json({ error: 'Failed to get waitlist status' });
  }
});

// Get all waitlist entries for user
router.get('/my-waitlists', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const { data: entries, error } = await supabaseAdmin
      .from('waitlist')
      .select('*, events(id, title, date, location_data, banner_url)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ waitlist_entries: entries || [] });
  } catch (error) {
    console.error('Get my waitlists error:', error);
    res.status(500).json({ error: 'Failed to get waitlist entries' });
  }
});

// (Organizer) Get waitlist for an event
router.get('/event/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { eventId } = req.params;

    // Check if user is the organizer
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('organizer_id')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== userId && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You are not authorized to view this waitlist' });
      return;
    }

    const { data: entries, error, count } = await supabaseAdmin
      .from('waitlist')
      .select('*, users!user_id(email, profile_data)', { count: 'exact' })
      .eq('event_id', eventId)
      .order('position', { ascending: true });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      waitlist: entries || [],
      total: count || 0,
    });
  } catch (error) {
    console.error('Get event waitlist error:', error);
    res.status(500).json({ error: 'Failed to get waitlist' });
  }
});

// (Organizer) Notify waitlist users when spots open
router.post('/notify/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { eventId } = req.params;
    const { count = 1 } = req.body;

    // Check if user is the organizer
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('organizer_id, title')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== userId && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You are not authorized to manage this waitlist' });
      return;
    }

    // Get top N waitlist entries
    const { data: entries, error } = await supabaseAdmin
      .from('waitlist')
      .select('*, users!user_id(email, profile_data)')
      .eq('event_id', eventId)
      .eq('status', 'waiting')
      .order('position', { ascending: true })
      .limit(count);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (!entries || entries.length === 0) {
      res.json({ message: 'No users on waitlist to notify' });
      return;
    }

    // Update status to 'notified'
    const entryIds = entries.map((e) => e.id);
    await supabaseAdmin
      .from('waitlist')
      .update({ 
        status: 'notified', 
        notified_at: new Date().toISOString() 
      })
      .in('id', entryIds);

    // In a real app, you would send emails here
    // For now, we just return the list of notified users
    const notifiedUsers = entries.map((e) => ({
      email: e.users?.email,
      name: e.users?.profile_data?.name,
      position: e.position,
    }));

    res.json({
      message: `Notified ${entries.length} users from the waitlist`,
      notified_users: notifiedUsers,
    });
  } catch (error) {
    console.error('Notify waitlist error:', error);
    res.status(500).json({ error: 'Failed to notify waitlist users' });
  }
});

export default router;
