import { Router, Request, Response } from 'express';
import { supabase } from '../config/supabase.js';
import stripe from '../config/stripe.js';
import { authMiddleware } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = Router();

// Create Stripe checkout session
router.post('/create-checkout', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { event_id, ticket_id, quantity = 1 } = req.body;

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

    // Create pending booking
    const bookingId = uuidv4();
    await supabase.from('bookings').insert({
      id: bookingId,
      user_id: req.user!.id,
      event_id,
      ticket_id,
      quantity,
      status: 'pending',
      total_amount: ticket.price * quantity,
    });

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: `${event.title} - ${ticket.name}`,
              description: event.description.substring(0, 500),
              images: event.banner_url ? [event.banner_url] : [],
            },
            unit_amount: Math.round(ticket.price * 100), // Stripe expects amount in paise
          },
          quantity,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/booking/success?session_id={CHECKOUT_SESSION_ID}&booking_id=${bookingId}`,
      cancel_url: `${process.env.FRONTEND_URL}/events/${event_id}?cancelled=true`,
      metadata: {
        booking_id: bookingId,
        event_id,
        ticket_id,
        user_id: req.user!.id,
        quantity: quantity.toString(),
      },
      customer_email: req.user!.email,
    });

    res.json({
      sessionId: session.id,
      url: session.url,
      bookingId,
    });
  } catch (error) {
    console.error('Create checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Stripe webhook handler
router.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['stripe-signature'] as string;
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as any;
      const { booking_id, ticket_id, quantity } = session.metadata;

      // Generate QR code
      const qrCodeString = await QRCode.toDataURL(booking_id);

      // Update booking status
      await supabase
        .from('bookings')
        .update({
          status: 'confirmed',
          payment_intent_id: session.payment_intent,
          qr_code_string: qrCodeString,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking_id);

      // Update ticket sold count
      const { data: ticket } = await supabase
        .from('tickets')
        .select('sold')
        .eq('id', ticket_id)
        .single();

      if (ticket) {
        await supabase
          .from('tickets')
          .update({ sold: ticket.sold + parseInt(quantity) })
          .eq('id', ticket_id);
      }

      console.log('Payment completed for booking:', booking_id);
      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object as any;
      const { booking_id } = session.metadata;

      // Cancel the pending booking
      await supabase
        .from('bookings')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', booking_id);

      console.log('Checkout expired for booking:', booking_id);
      break;
    }

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
});

// Verify payment status
router.get('/verify/:sessionId', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const bookingId = session.metadata?.booking_id;

      const { data: booking } = await supabase
        .from('bookings')
        .select('*, events(*), tickets(*)')
        .eq('id', bookingId)
        .single();

      res.json({
        status: 'success',
        booking,
      });
    } else {
      res.json({
        status: session.payment_status,
        message: 'Payment not completed',
      });
    }
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Request refund
router.post('/refund/:bookingId', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;

    const { data: booking } = await supabase
      .from('bookings')
      .select('*, events(*)')
      .eq('id', bookingId)
      .single();

    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    if (booking.user_id !== req.user!.id && req.user!.role === 'attendee') {
      res.status(403).json({ error: 'Not authorized to refund this booking' });
      return;
    }

    if (booking.status !== 'confirmed') {
      res.status(400).json({ error: 'Booking cannot be refunded' });
      return;
    }

    if (!booking.payment_intent_id) {
      res.status(400).json({ error: 'No payment found for this booking' });
      return;
    }

    // Create refund in Stripe
    const refund = await stripe.refunds.create({
      payment_intent: booking.payment_intent_id,
    });

    // Update booking status
    await supabase
      .from('bookings')
      .update({ status: 'refunded', updated_at: new Date().toISOString() })
      .eq('id', bookingId);

    // Restore ticket count
    const { data: ticket } = await supabase
      .from('tickets')
      .select('sold')
      .eq('id', booking.ticket_id)
      .single();

    if (ticket) {
      await supabase
        .from('tickets')
        .update({ sold: Math.max(0, ticket.sold - booking.quantity) })
        .eq('id', booking.ticket_id);
    }

    res.json({
      status: 'refunded',
      refund: refund.id,
    });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
});

export default router;
