import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = Router();

// Check if we're in mock mode (no Stripe key or explicitly set)
const MOCK_PAYMENTS = !process.env.STRIPE_SECRET_KEY || process.env.MOCK_PAYMENTS === 'true';
console.log('🎭 Mock Payments Mode:', MOCK_PAYMENTS ? 'ENABLED' : 'DISABLED');

// Lazy load Stripe only when needed
let stripe: any = null;
async function getStripe() {
  if (!stripe && !MOCK_PAYMENTS) {
    const { default: stripeModule } = await import('../config/stripe.js');
    stripe = stripeModule;
  }
  return stripe;
}

// Create checkout session (Stripe or Mock)
router.post('/create-checkout', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { event_id, ticket_id, quantity = 1 } = req.body;
    console.log('📦 Create checkout request:', { event_id, ticket_id, quantity, user_id: req.user?.id });

    // Get event and ticket info
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('id', event_id)
      .single();

    if (eventError || !event) {
      console.error('Event fetch error:', eventError);
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const { data: ticket, error: ticketError } = await supabaseAdmin
      .from('tickets')
      .select('*')
      .eq('id', ticket_id)
      .single();

    if (ticketError || !ticket) {
      console.error('Ticket fetch error:', ticketError);
      res.status(404).json({ error: 'Ticket type not found' });
      return;
    }

    // Check availability
    const sold = ticket.sold || 0;
    if (sold + quantity > ticket.quantity) {
      res.status(400).json({ error: 'Not enough tickets available' });
      return;
    }

    // Create booking ID
    const bookingId = uuidv4();
    const totalAmount = ticket.price * quantity;

    // Generate QR code
    const qrCodeString = await QRCode.toDataURL(bookingId);

    if (MOCK_PAYMENTS || totalAmount === 0) {
      // MOCK PAYMENT MODE - Instantly confirm booking
      console.log('🎭 Mock payment mode - creating instant booking for user:', req.user!.id);
      
      // Create confirmed booking directly using admin client
      const { data: newBooking, error: bookingError } = await supabaseAdmin.from('bookings').insert({
        id: bookingId,
        user_id: req.user!.id,
        event_id,
        ticket_id,
        quantity,
        status: 'confirmed',
        total_amount: totalAmount,
        payment_intent_id: `mock_${Date.now()}`,
        qr_code_string: qrCodeString,
      }).select().single();

      if (bookingError) {
        console.error('Booking creation error:', bookingError);
        res.status(500).json({ error: 'Failed to create booking', details: bookingError.message });
        return;
      }
      
      console.log('✅ Booking created:', newBooking?.id);

      // Update ticket sold count
      const { error: ticketUpdateError } = await supabaseAdmin
        .from('tickets')
        .update({ sold: sold + quantity })
        .eq('id', ticket_id);
      
      if (ticketUpdateError) {
        console.error('Ticket update error:', ticketUpdateError);
      }

      // Return mock checkout URL that goes directly to success
      const mockSessionId = `mock_session_${bookingId}`;
      const successUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/booking/success?session_id=${mockSessionId}&booking_id=${bookingId}`;
      
      console.log('🎫 Mock payment success, redirecting to:', successUrl);
      
      res.json({
        sessionId: mockSessionId,
        url: successUrl,
        bookingId,
        mock: true,
        message: totalAmount === 0 ? 'Free ticket booked!' : 'Mock payment - booking confirmed instantly'
      });
      return;
    }

    // REAL STRIPE PAYMENT MODE
    const stripeClient = await getStripe();
    if (!stripeClient) {
      res.status(500).json({ error: 'Payment system not configured' });
      return;
    }

    // Create pending booking
    await supabaseAdmin.from('bookings').insert({
      id: bookingId,
      user_id: req.user!.id,
      event_id,
      ticket_id,
      quantity,
      status: 'pending',
      total_amount: totalAmount,
    });

    // Create Stripe checkout session
    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: `${event.title} - ${ticket.name}`,
              description: event.description?.substring(0, 500) || '',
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
      mock: false
    });
  } catch (error) {
    console.error('Create checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Stripe webhook handler
router.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  if (MOCK_PAYMENTS) {
    res.json({ received: true, mock: true });
    return;
  }

  const sig = req.headers['stripe-signature'] as string;
  let event;

  try {
    const stripeClient = await getStripe();
    if (!stripeClient) {
      res.status(500).json({ error: 'Stripe not configured' });
      return;
    }

    event = stripeClient.webhooks.constructEvent(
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
      await supabaseAdmin
        .from('bookings')
        .update({
          status: 'confirmed',
          payment_intent_id: session.payment_intent,
          qr_code_string: qrCodeString,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking_id);

      // Update ticket sold count
      const { data: ticket } = await supabaseAdmin
        .from('tickets')
        .select('sold')
        .eq('id', ticket_id)
        .single();

      if (ticket) {
        await supabaseAdmin
          .from('tickets')
          .update({ sold: (ticket.sold || 0) + parseInt(quantity) })
          .eq('id', ticket_id);
      }

      console.log('Payment completed for booking:', booking_id);
      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object as any;
      const { booking_id } = session.metadata;

      // Cancel the pending booking
      await supabaseAdmin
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
    console.log('🔍 Verifying session:', sessionId);

    // Handle mock session IDs
    if (sessionId.startsWith('mock_session_')) {
      const bookingId = sessionId.replace('mock_session_', '');
      console.log('🎭 Mock session, fetching booking:', bookingId);
      
      const { data: booking, error } = await supabaseAdmin
        .from('bookings')
        .select('*, events(*), tickets(*)')
        .eq('id', bookingId)
        .single();

      if (error) {
        console.error('Booking fetch error:', error);
      }

      if (booking) {
        console.log('✅ Booking found:', booking.id);
        res.json({
          status: 'success',
          booking,
          mock: true
        });
      } else {
        console.log('❌ Booking not found');
        res.json({
          status: 'not_found',
          message: 'Booking not found'
        });
      }
      return;
    }

    // Real Stripe verification
    const stripeClient = await getStripe();
    if (!stripeClient) {
      res.status(500).json({ error: 'Payment system not configured' });
      return;
    }

    const session = await stripeClient.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const bookingId = session.metadata?.booking_id;

      const { data: booking } = await supabaseAdmin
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

    const { data: booking } = await supabaseAdmin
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

    // Handle mock refunds
    if (MOCK_PAYMENTS || booking.payment_intent_id?.startsWith('mock_')) {
      // Update booking status
      await supabaseAdmin
        .from('bookings')
        .update({ status: 'refunded', updated_at: new Date().toISOString() })
        .eq('id', bookingId);

      // Restore ticket count
      const { data: ticket } = await supabaseAdmin
        .from('tickets')
        .select('sold')
        .eq('id', booking.ticket_id)
        .single();

      if (ticket) {
        await supabaseAdmin
          .from('tickets')
          .update({ sold: Math.max(0, (ticket.sold || 0) - booking.quantity) })
          .eq('id', booking.ticket_id);
      }

      res.json({
        status: 'refunded',
        refund: `mock_refund_${Date.now()}`,
        mock: true
      });
      return;
    }

    if (!booking.payment_intent_id) {
      res.status(400).json({ error: 'No payment found for this booking' });
      return;
    }

    // Create refund in Stripe
    const stripeClient = await getStripe();
    if (!stripeClient) {
      res.status(500).json({ error: 'Payment system not configured' });
      return;
    }

    const refund = await stripeClient.refunds.create({
      payment_intent: booking.payment_intent_id,
    });

    // Update booking status
    await supabaseAdmin
      .from('bookings')
      .update({ status: 'refunded', updated_at: new Date().toISOString() })
      .eq('id', bookingId);

    // Restore ticket count
    const { data: ticket } = await supabaseAdmin
      .from('tickets')
      .select('sold')
      .eq('id', booking.ticket_id)
      .single();

    if (ticket) {
      await supabaseAdmin
        .from('tickets')
        .update({ sold: Math.max(0, (ticket.sold || 0) - booking.quantity) })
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
