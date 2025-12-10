import { Router, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Schedule an event to be published later
router.post('/schedule/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const { publishAt } = req.body;
    const userId = req.user?.id;

    if (!publishAt) {
      res.status(400).json({ error: 'Publish date/time is required' });
      return;
    }

    const publishDate = new Date(publishAt);
    if (publishDate <= new Date()) {
      res.status(400).json({ error: 'Publish date must be in the future' });
      return;
    }

    // Fetch the event
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('organizer_id', userId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found or you do not own this event' });
      return;
    }

    // Check if event date is after publish date
    const eventDate = new Date(event.date);
    if (publishDate >= eventDate) {
      res.status(400).json({ error: 'Publish date must be before the event date' });
      return;
    }

    // Update event with scheduled publish
    const { data: updatedEvent, error: updateError } = await supabase
      .from('events')
      .update({
        status: 'scheduled',
        scheduled_publish_at: publishDate.toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: `Event scheduled to publish on ${publishDate.toLocaleDateString('en-IN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}`,
      event: {
        id: updatedEvent.id,
        title: updatedEvent.title,
        status: updatedEvent.status,
        scheduled_publish_at: updatedEvent.scheduled_publish_at
      }
    });
  } catch (error) {
    console.error('Schedule event error:', error);
    res.status(500).json({ error: 'Failed to schedule event' });
  }
});

// Cancel scheduled publishing (set back to draft)
router.post('/unschedule/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const userId = req.user?.id;

    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('organizer_id', userId)
      .eq('status', 'scheduled')
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Scheduled event not found' });
      return;
    }

    const { error: updateError } = await supabase
      .from('events')
      .update({
        status: 'draft',
        scheduled_publish_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId);

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: 'Event scheduling cancelled. Event is now a draft.'
    });
  } catch (error) {
    console.error('Unschedule event error:', error);
    res.status(500).json({ error: 'Failed to cancel scheduling' });
  }
});

// Publish event immediately
router.post('/publish/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const userId = req.user?.id;

    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('organizer_id', userId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found or you do not own this event' });
      return;
    }

    if (event.status === 'published') {
      res.status(400).json({ error: 'Event is already published' });
      return;
    }

    const { error: updateError } = await supabase
      .from('events')
      .update({
        status: 'published',
        scheduled_publish_at: null,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId);

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: 'Event published successfully!'
    });
  } catch (error) {
    console.error('Publish event error:', error);
    res.status(500).json({ error: 'Failed to publish event' });
  }
});

// Unpublish event (set back to draft)
router.post('/unpublish/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const userId = req.user?.id;

    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('organizer_id', userId)
      .eq('status', 'published')
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Published event not found' });
      return;
    }

    // Check if there are any confirmed bookings
    const { count: bookingCount } = await supabase
      .from('bookings')
      .select('id', { count: 'exact' })
      .eq('event_id', eventId)
      .eq('status', 'confirmed');

    if (bookingCount && bookingCount > 0) {
      res.status(400).json({ 
        error: 'Cannot unpublish event with confirmed bookings',
        bookings_count: bookingCount
      });
      return;
    }

    const { error: updateError } = await supabase
      .from('events')
      .update({
        status: 'draft',
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId);

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: 'Event unpublished and set to draft'
    });
  } catch (error) {
    console.error('Unpublish event error:', error);
    res.status(500).json({ error: 'Failed to unpublish event' });
  }
});

// Get all scheduled events for organizer
router.get('/scheduled', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const { data: events, error } = await supabase
      .from('events')
      .select('id, title, date, scheduled_publish_at, created_at')
      .eq('organizer_id', userId)
      .eq('status', 'scheduled')
      .order('scheduled_publish_at', { ascending: true });

    if (error) throw error;

    res.json({
      events: events?.map(e => ({
        ...e,
        publishes_in: getTimeUntil(new Date(e.scheduled_publish_at))
      })) || []
    });
  } catch (error) {
    console.error('Get scheduled events error:', error);
    res.status(500).json({ error: 'Failed to get scheduled events' });
  }
});

// Process scheduled events (called by cron job or scheduler)
router.post('/process-scheduled', async (req, res) => {
  try {
    // This would typically be protected by a secret key for cron jobs
    const { authorization } = req.headers;
    if (authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const now = new Date().toISOString();

    // Find all events scheduled to publish before now
    const { data: eventsToPublish, error: fetchError } = await supabase
      .from('events')
      .select('id, title')
      .eq('status', 'scheduled')
      .lte('scheduled_publish_at', now);

    if (fetchError) throw fetchError;

    if (!eventsToPublish || eventsToPublish.length === 0) {
      res.json({ message: 'No events to publish', count: 0 });
      return;
    }

    // Publish all scheduled events
    const eventIds = eventsToPublish.map(e => e.id);
    const { error: updateError } = await supabase
      .from('events')
      .update({
        status: 'published',
        scheduled_publish_at: null,
        published_at: now,
        updated_at: now
      })
      .in('id', eventIds);

    if (updateError) throw updateError;

    console.log(`Published ${eventIds.length} scheduled events`);

    res.json({
      success: true,
      message: `Published ${eventIds.length} events`,
      events: eventsToPublish
    });
  } catch (error) {
    console.error('Process scheduled events error:', error);
    res.status(500).json({ error: 'Failed to process scheduled events' });
  }
});

// Helper function to get time until publish
function getTimeUntil(date: Date): string {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default router;
