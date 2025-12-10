import { Router, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { sendEmail } from '../services/emailService.js';

const router = Router();

// Request ticket transfer to another email
router.post('/request/:bookingId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const { recipientEmail, recipientName, message } = req.body;
    const userId = req.user?.id;

    if (!recipientEmail) {
      res.status(400).json({ error: 'Recipient email is required' });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      res.status(400).json({ error: 'Invalid email format' });
      return;
    }

    // Fetch the booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        *,
        events(id, title, date, time, venue, organizer_id)
      `)
      .eq('id', bookingId)
      .eq('user_id', userId)
      .single();

    if (bookingError || !booking) {
      res.status(404).json({ error: 'Booking not found or you do not own this ticket' });
      return;
    }

    // Check if booking can be transferred
    if (booking.status !== 'confirmed') {
      res.status(400).json({ error: 'Only confirmed bookings can be transferred' });
      return;
    }

    // Check if event hasn't passed
    const eventDate = new Date(booking.events.date);
    if (eventDate < new Date()) {
      res.status(400).json({ error: 'Cannot transfer tickets for past events' });
      return;
    }

    // Check for existing pending transfer
    const { data: existingTransfer } = await supabase
      .from('ticket_transfers')
      .select('id')
      .eq('booking_id', bookingId)
      .eq('status', 'pending')
      .single();

    if (existingTransfer) {
      res.status(400).json({ error: 'A transfer request is already pending for this ticket' });
      return;
    }

    // Generate transfer token
    const transferToken = `TRF-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 48); // 48 hour expiry

    // Create transfer request
    const { data: transfer, error: transferError } = await supabase
      .from('ticket_transfers')
      .insert({
        booking_id: bookingId,
        from_user_id: userId,
        recipient_email: recipientEmail.toLowerCase(),
        recipient_name: recipientName || null,
        message: message || null,
        transfer_token: transferToken,
        status: 'pending',
        expires_at: expiresAt.toISOString(),
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (transferError) throw transferError;

    // Send email to recipient
    const transferLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/tickets/accept-transfer?token=${transferToken}`;
    
    await sendEmail(
      recipientEmail,
      'ticketTransfer',
      {
        senderEmail: req.user?.email || 'A Festiv user',
        eventTitle: booking.events.title,
        eventDate: new Date(booking.events.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        eventTime: booking.events.time,
        eventVenue: booking.events.venue,
        message: message || undefined,
        transferLink,
        expiresAt: expiresAt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      }
    );

    res.json({
      success: true,
      message: 'Transfer request sent successfully',
      transfer: {
        id: transfer.id,
        recipient_email: recipientEmail,
        expires_at: expiresAt.toISOString(),
        status: 'pending'
      }
    });
  } catch (error) {
    console.error('Transfer request error:', error);
    res.status(500).json({ error: 'Failed to create transfer request' });
  }
});

// Accept ticket transfer
router.post('/accept', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { transferToken } = req.body;
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    if (!transferToken) {
      res.status(400).json({ error: 'Transfer token is required' });
      return;
    }

    // Fetch the transfer request
    const { data: transfer, error: transferError } = await supabase
      .from('ticket_transfers')
      .select(`
        *,
        bookings(
          id, user_id, ticket_id, quantity, total_amount, status,
          events(id, title, date, organizer_id)
        )
      `)
      .eq('transfer_token', transferToken)
      .eq('status', 'pending')
      .single();

    if (transferError || !transfer) {
      res.status(404).json({ error: 'Transfer request not found or already processed' });
      return;
    }

    // Verify recipient email matches
    if (transfer.recipient_email.toLowerCase() !== userEmail?.toLowerCase()) {
      res.status(403).json({ error: 'This transfer was sent to a different email address' });
      return;
    }

    // Check if transfer has expired
    if (new Date(transfer.expires_at) < new Date()) {
      await supabase
        .from('ticket_transfers')
        .update({ status: 'expired' })
        .eq('id', transfer.id);
      
      res.status(400).json({ error: 'This transfer has expired' });
      return;
    }

    // Start transaction: Update booking and transfer
    // Update the booking to new user
    const { error: updateBookingError } = await supabase
      .from('bookings')
      .update({
        user_id: userId,
        updated_at: new Date().toISOString()
      })
      .eq('id', transfer.booking_id);

    if (updateBookingError) throw updateBookingError;

    // Update transfer status
    const { error: updateTransferError } = await supabase
      .from('ticket_transfers')
      .update({
        to_user_id: userId,
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', transfer.id);

    if (updateTransferError) throw updateTransferError;

    // Notify original owner
    const { data: originalUser } = await supabase
      .from('profiles')
      .select('email, name')
      .eq('id', transfer.from_user_id)
      .single();

    if (originalUser?.email) {
      await sendEmail(
        originalUser.email,
        'transferComplete',
        {
          eventTitle: transfer.bookings.events.title,
          recipientEmail: transfer.recipient_email
        }
      );
    }

    res.json({
      success: true,
      message: 'Ticket transfer accepted successfully',
      booking: {
        id: transfer.booking_id,
        event_title: transfer.bookings.events.title,
        event_date: transfer.bookings.events.date
      }
    });
  } catch (error) {
    console.error('Accept transfer error:', error);
    res.status(500).json({ error: 'Failed to accept transfer' });
  }
});

// Cancel pending transfer (by original owner)
router.post('/cancel/:transferId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { transferId } = req.params;
    const userId = req.user?.id;

    // Fetch the transfer
    const { data: transfer, error } = await supabase
      .from('ticket_transfers')
      .select('*')
      .eq('id', transferId)
      .eq('from_user_id', userId)
      .eq('status', 'pending')
      .single();

    if (error || !transfer) {
      res.status(404).json({ error: 'Transfer not found or already processed' });
      return;
    }

    // Cancel the transfer
    const { error: updateError } = await supabase
      .from('ticket_transfers')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString()
      })
      .eq('id', transferId);

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: 'Transfer cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel transfer error:', error);
    res.status(500).json({ error: 'Failed to cancel transfer' });
  }
});

// Get my pending transfers (outgoing)
router.get('/my-transfers', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const { data: transfers, error } = await supabase
      .from('ticket_transfers')
      .select(`
        *,
        bookings(
          id,
          events(id, title, date, venue, image_url)
        )
      `)
      .eq('from_user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({
      transfers: transfers?.map(t => ({
        id: t.id,
        recipient_email: t.recipient_email,
        recipient_name: t.recipient_name,
        status: t.status,
        expires_at: t.expires_at,
        created_at: t.created_at,
        completed_at: t.completed_at,
        event: t.bookings?.events
      })) || []
    });
  } catch (error) {
    console.error('Get transfers error:', error);
    res.status(500).json({ error: 'Failed to get transfers' });
  }
});

// Verify transfer token (for recipients before login/signup)
router.get('/verify/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const { data: transfer, error } = await supabase
      .from('ticket_transfers')
      .select(`
        id, recipient_email, expires_at, status,
        bookings(
          events(id, title, date, time, venue, image_url)
        )
      `)
      .eq('transfer_token', token)
      .single();

    if (error || !transfer) {
      res.status(404).json({ error: 'Transfer not found' });
      return;
    }

    if (transfer.status !== 'pending') {
      res.status(400).json({ error: 'Transfer is no longer valid', status: transfer.status });
      return;
    }

    if (new Date(transfer.expires_at) < new Date()) {
      res.status(400).json({ error: 'Transfer has expired' });
      return;
    }

    // Extract event from nested relations
    const booking = transfer.bookings as any;
    const event = booking?.events?.[0] || booking?.events;

    res.json({
      valid: true,
      recipient_email: transfer.recipient_email,
      expires_at: transfer.expires_at,
      event
    });
  } catch (error) {
    console.error('Verify transfer error:', error);
    res.status(500).json({ error: 'Failed to verify transfer' });
  }
});

export default router;
