import { Router, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { sendEmail } from '../services/emailService.js';

const router = Router();

// Request a refund
router.post('/request/:bookingId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const { reason } = req.body;
    const userId = req.user?.id;

    // Fetch the booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        *,
        events(title, date, organizer_id, meta_data),
        users!user_id(email, profile_data)
      `)
      .eq('id', bookingId)
      .eq('user_id', userId)
      .single();

    if (bookingError || !booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // Check if already refunded or cancelled
    if (booking.status === 'refunded') {
      res.status(400).json({ error: 'This booking has already been refunded' });
      return;
    }

    if (booking.status === 'cancelled') {
      res.status(400).json({ error: 'This booking has already been cancelled' });
      return;
    }

    // Check refund eligibility based on event date
    const eventDate = new Date(booking.events.date);
    const now = new Date();
    const hoursUntilEvent = (eventDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Get refund policy from event meta_data or use default
    const refundPolicy = booking.events.meta_data?.refund_policy || {
      full_refund_hours: 168, // 7 days
      partial_refund_hours: 72, // 3 days
      partial_refund_percent: 50,
      no_refund_hours: 24 // 1 day
    };

    let refundPercent = 0;
    let refundAmount = 0;
    let refundStatus = 'rejected';
    let refundMessage = '';

    if (eventDate < now) {
      refundMessage = 'Cannot refund tickets for past events';
    } else if (hoursUntilEvent < refundPolicy.no_refund_hours) {
      refundMessage = `Refunds are not available within ${refundPolicy.no_refund_hours} hours of the event`;
    } else if (hoursUntilEvent < refundPolicy.partial_refund_hours) {
      refundPercent = refundPolicy.partial_refund_percent;
      refundAmount = (booking.total_amount * refundPercent) / 100;
      refundStatus = 'partial';
      refundMessage = `Partial refund of ${refundPercent}% approved`;
    } else {
      refundPercent = 100;
      refundAmount = booking.total_amount;
      refundStatus = 'full';
      refundMessage = 'Full refund approved';
    }

    // Create refund request record
    const { data: refundRequest, error: refundError } = await supabase
      .from('refund_requests')
      .insert({
        booking_id: bookingId,
        user_id: userId,
        event_id: booking.event_id,
        original_amount: booking.total_amount,
        refund_amount: refundAmount,
        refund_percent: refundPercent,
        status: refundStatus === 'rejected' ? 'rejected' : 'pending',
        reason: reason || 'No reason provided',
        hours_until_event: Math.round(hoursUntilEvent),
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (refundError) {
      // If refund_requests table doesn't exist, just update booking status
      if (refundError.code === '42P01') {
        // Update booking status
        if (refundStatus !== 'rejected') {
          await supabase
            .from('bookings')
            .update({ 
              status: 'refunded',
              updated_at: new Date().toISOString()
            })
            .eq('id', bookingId);
        }
      } else {
        throw refundError;
      }
    }

    // If approved, process the refund (mock for now)
    if (refundStatus !== 'rejected' && booking.payment_intent_id) {
      // In production, you would integrate with a payment gateway to process refund
      // Currently using mock payment system
      await supabase
        .from('bookings')
        .update({ 
          status: 'refunded',
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId);

      // Restore ticket quantity
      if (booking.ticket_id) {
        await supabase.rpc('decrement_ticket_sold', {
          p_ticket_id: booking.ticket_id,
          p_quantity: booking.quantity || 1
        });
      }

      // Send refund confirmation email
      const userEmail = booking.users?.email;
      const userName = booking.users?.profile_data?.name || 'Customer';
      if (userEmail) {
        await sendEmail(userEmail, 'refundConfirmation', {
          userName,
          eventTitle: booking.events.title,
          refundAmount,
          bookingId
        });
      }
    }

    res.json({
      success: refundStatus !== 'rejected',
      status: refundStatus,
      message: refundMessage,
      refund_amount: refundAmount,
      refund_percent: refundPercent,
      booking_id: bookingId
    });
  } catch (error) {
    console.error('Refund request error:', error);
    res.status(500).json({ error: 'Failed to process refund request' });
  }
});

// Get refund status
router.get('/status/:bookingId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    const { data: booking, error } = await supabase
      .from('bookings')
      .select('id, status, total_amount, updated_at')
      .eq('id', bookingId)
      .eq('user_id', userId)
      .single();

    if (error || !booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    res.json({
      booking_id: booking.id,
      status: booking.status,
      is_refunded: booking.status === 'refunded',
      original_amount: booking.total_amount,
      updated_at: booking.updated_at
    });
  } catch (error) {
    console.error('Refund status error:', error);
    res.status(500).json({ error: 'Failed to get refund status' });
  }
});

// Organizer: View refund requests for their events
router.get('/event/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const userId = req.user?.id;

    // Verify organizer owns the event
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, organizer_id')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to view refunds for this event' });
      return;
    }

    // Get refunded bookings
    const { data: refunds, error } = await supabase
      .from('bookings')
      .select(`
        id,
        status,
        total_amount,
        quantity,
        created_at,
        updated_at,
        users!user_id(email, profile_data)
      `)
      .eq('event_id', eventId)
      .eq('status', 'refunded')
      .order('updated_at', { ascending: false });

    if (error) throw error;

    res.json({
      event_id: eventId,
      total_refunds: refunds?.length || 0,
      total_refunded_amount: refunds?.reduce((sum, r) => sum + (r.total_amount || 0), 0) || 0,
      refunds: refunds || []
    });
  } catch (error) {
    console.error('Get event refunds error:', error);
    res.status(500).json({ error: 'Failed to get refund data' });
  }
});

export default router;
