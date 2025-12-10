import { Router, Request, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = Router();

// Get user's bookings
router.get('/my-bookings', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    // Use supabaseAdmin to bypass RLS since we've already verified the user via authMiddleware
    const { data: bookings, error } = await supabaseAdmin
      .from('bookings')
      .select(`
        *,
        events(*),
        tickets(*)
      `)
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Get single booking
router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Use supabaseAdmin to bypass RLS
    const { data: booking, error } = await supabaseAdmin
      .from('bookings')
      .select(`
        *,
        events(*),
        tickets(*)
      `)
      .eq('id', id)
      .single();

    if (error || !booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // Check if user owns this booking or is admin/organizer
    if (booking.user_id !== req.user!.id && req.user!.role === 'attendee') {
      res.status(403).json({ error: 'Not authorized to view this booking' });
      return;
    }

    res.json({ booking });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

// Create booking (for free events or after payment)
router.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { event_id, ticket_id, quantity = 1, payment_confirmed = false } = req.body;

    // Get event and ticket info
    const { data: event } = await supabase
      .from('events')
      .select('*')
      .eq('id', event_id)
      .single();

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const { data: ticket } = await supabase
      .from('tickets')
      .select('*')
      .eq('id', ticket_id)
      .single();

    if (!ticket) {
      res.status(404).json({ error: 'Ticket type not found' });
      return;
    }

    // Check availability
    if (ticket.sold + quantity > ticket.quantity) {
      res.status(400).json({ error: 'Not enough tickets available' });
      return;
    }

    // Create booking for free events OR when payment is confirmed (from fake payment gateway)
    if (ticket.price === 0 || payment_confirmed) {
      const bookingId = uuidv4();
      const qrCodeString = await QRCode.toDataURL(bookingId);
      
      // Calculate total with fees for paid events
      const subtotal = ticket.price * quantity;
      const convenienceFee = Math.round(subtotal * 0.02);
      const gst = Math.round(convenienceFee * 0.18);
      const totalAmount = subtotal + convenienceFee + gst;

      // Use supabaseAdmin to bypass RLS for server-side booking creation
      const { data: booking, error } = await supabaseAdmin
        .from('bookings')
        .insert({
          id: bookingId,
          user_id: req.user!.id,
          event_id,
          ticket_id,
          quantity,
          status: 'confirmed',
          total_amount: ticket.price === 0 ? 0 : totalAmount,
          qr_code_string: qrCodeString,
        })
        .select()
        .single();

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      // Update sold count
      await supabaseAdmin
        .from('tickets')
        .update({ sold: ticket.sold + quantity })
        .eq('id', ticket_id);

      res.status(201).json({ booking });
      return;
    }

    // For paid events, return info for Stripe checkout
    res.json({
      requires_payment: true,
      event,
      ticket,
      quantity,
      total_amount: ticket.price * quantity,
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// Cancel booking
router.patch('/:id/cancel', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Use supabaseAdmin to bypass RLS
    const { data: booking } = await supabaseAdmin
      .from('bookings')
      .select('*, tickets(*), events(*)')
      .eq('id', id)
      .single();

    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    if (booking.user_id !== req.user!.id && req.user!.role === 'attendee') {
      res.status(403).json({ error: 'Not authorized to cancel this booking' });
      return;
    }

    if (booking.status === 'cancelled') {
      res.status(400).json({ error: 'Booking is already cancelled' });
      return;
    }

    // Check if event has already passed
    if (new Date(booking.events.date) < new Date()) {
      res.status(400).json({ error: 'Cannot cancel booking for past events' });
      return;
    }

    // Calculate cancellation fee (10%)
    const cancellationFee = Math.round(booking.total_amount * 0.10);
    const refundAmount = booking.total_amount - cancellationFee;

    // Update booking status
    const { data: updatedBooking, error } = await supabaseAdmin
      .from('bookings')
      .update({ 
        status: 'cancelled', 
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Restore ticket count
    await supabaseAdmin
      .from('tickets')
      .update({ sold: Math.max(0, booking.tickets.sold - booking.quantity) })
      .eq('id', booking.ticket_id);

    res.json({ 
      booking: updatedBooking,
      cancellation_fee: cancellationFee,
      refund_amount: refundAmount
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Verify booking QR code (for organizers)
router.post('/verify', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { booking_id } = req.body;

    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        *,
        events(organizer_id, title),
        users!user_id(email, profile_data)
      `)
      .eq('id', booking_id)
      .single();

    if (error || !booking) {
      res.status(404).json({ valid: false, error: 'Booking not found' });
      return;
    }

    // Check if user is the organizer
    if (booking.events.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to verify bookings for this event' });
      return;
    }

    if (booking.status !== 'confirmed') {
      res.status(400).json({ 
        valid: false, 
        error: `Booking is ${booking.status}`,
        booking 
      });
      return;
    }

    res.json({
      valid: true,
      booking: {
        id: booking.id,
        event_title: booking.events.title,
        attendee_email: booking.users.email,
        attendee_name: booking.users.profile_data?.name,
        quantity: booking.quantity,
        status: booking.status,
      },
    });
  } catch (error) {
    console.error('Verify booking error:', error);
    res.status(500).json({ error: 'Failed to verify booking' });
  }
});

// Get event bookings (for organizers)
router.get('/event/:eventId', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;

    // Check if user is organizer of this event
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', eventId)
      .single();

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to view bookings for this event' });
      return;
    }

    const { data: bookings, error } = await supabase
      .from('bookings')
      .select(`
        *,
        users!user_id(email, profile_data),
        tickets(type, name)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ bookings });
  } catch (error) {
    console.error('Get event bookings error:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

export default router;
