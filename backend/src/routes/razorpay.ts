import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import razorpay from '../config/razorpay';
import { supabase } from '../config/supabase';
import { authMiddleware } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = Router();

// Check if we're in mock mode (no Razorpay keys configured)
const isMockMode = !process.env.RAZORPAY_KEY_ID || 
                   process.env.RAZORPAY_KEY_ID === 'rzp_test_your_key_id_here' ||
                   process.env.RAZORPAY_KEY_ID.includes('your_key');

// Create Razorpay Order
router.post('/create-order', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { event_id, ticket_id, quantity } = req.body;
    const userId = (req as any).user.id;

    // Validate ticket and get price
    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('*, events(*)')
      .eq('id', ticket_id)
      .single();

    if (ticketError || !ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Check availability
    const available = ticket.quantity - ticket.sold;
    if (quantity > available) {
      return res.status(400).json({ error: 'Not enough tickets available' });
    }

    const totalAmount = ticket.price * quantity;
    const bookingId = uuidv4();

    // MOCK MODE: Skip Razorpay API call
    if (isMockMode) {
      const mockOrderId = `mock_order_${uuidv4().slice(0, 8)}`;
      
      // Create pending booking
      const { error: bookingError } = await supabase
        .from('bookings')
        .insert({
          id: bookingId,
          user_id: userId,
          event_id,
          ticket_id,
          quantity,
          total_amount: totalAmount,
          status: 'pending',
          payment_intent_id: mockOrderId,
        });

      if (bookingError) {
        return res.status(500).json({ error: 'Failed to create booking' });
      }

      return res.json({
        order_id: mockOrderId,
        booking_id: bookingId,
        amount: totalAmount,
        currency: 'INR',
        key_id: 'mock_key',
        mock_mode: true,
        event: ticket.events,
        ticket: {
          name: ticket.name,
          price: ticket.price,
          quantity,
        },
      });
    }

    // REAL MODE: Create Razorpay order (amount in paise)
    const order = await razorpay.orders.create({
      amount: totalAmount * 100, // Convert to paise
      currency: 'INR',
      receipt: bookingId,
      notes: {
        event_id,
        ticket_id,
        user_id: userId,
        quantity: quantity.toString(),
      },
    });

    // Create pending booking
    const { error: bookingError } = await supabase
      .from('bookings')
      .insert({
        id: bookingId,
        user_id: userId,
        event_id,
        ticket_id,
        quantity,
        total_amount: totalAmount,
        status: 'pending',
        payment_intent_id: order.id,
      });

    if (bookingError) {
      return res.status(500).json({ error: 'Failed to create booking' });
    }

    res.json({
      order_id: order.id,
      booking_id: bookingId,
      amount: totalAmount,
      currency: 'INR',
      key_id: process.env.RAZORPAY_KEY_ID,
      mock_mode: false,
      event: ticket.events,
      ticket: {
        name: ticket.name,
        price: ticket.price,
        quantity,
      },
    });
  } catch (error: any) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Verify Payment
router.post('/verify-payment', authMiddleware, async (req: Request, res: Response) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      booking_id,
      mock_mode,
    } = req.body;

    // MOCK MODE: Skip signature verification
    if (mock_mode || isMockMode) {
      // Generate QR code
      const qrCodeDataUrl = await QRCode.toDataURL(booking_id, {
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      });

      // Update booking status
      const { data: booking, error } = await supabase
        .from('bookings')
        .update({
          status: 'confirmed',
          payment_intent_id: `mock_payment_${uuidv4().slice(0, 8)}`,
          qr_code_string: qrCodeDataUrl,
        })
        .eq('id', booking_id)
        .select('*, events(*), tickets(*)')
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update booking' });
      }

      // Update ticket sold count
      if (booking) {
        await supabase.rpc('increment_ticket_sold', {
          ticket_id: booking.ticket_id,
          quantity: booking.quantity,
        });
      }

      return res.json({
        status: 'success',
        message: 'Mock payment verified successfully',
        mock_mode: true,
        booking,
      });
    }

    // REAL MODE: Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    // Generate QR code
    const qrCodeDataUrl = await QRCode.toDataURL(booking_id, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });

    // Update booking status
    const { data: booking, error } = await supabase
      .from('bookings')
      .update({
        status: 'confirmed',
        payment_intent_id: razorpay_payment_id,
        qr_code_string: qrCodeDataUrl,
      })
      .eq('id', booking_id)
      .select('*, events(*), tickets(*)')
      .single();

    if (error) {
      return res.status(500).json({ error: 'Failed to update booking' });
    }

    // Update ticket sold count
    await supabase.rpc('increment_ticket_sold', {
      ticket_id: booking.ticket_id,
      quantity: booking.quantity,
    });

    res.json({
      status: 'success',
      message: 'Payment verified successfully',
      booking,
    });
  } catch (error: any) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

// Get payment status
router.get('/status/:bookingId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;

    const { data: booking, error } = await supabase
      .from('bookings')
      .select('*, events(*), tickets(*)')
      .eq('id', bookingId)
      .single();

    if (error || !booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json({ booking });
  } catch (error: any) {
    console.error('Get payment status error:', error);
    res.status(500).json({ error: 'Failed to get payment status' });
  }
});

// Webhook for Razorpay events (optional)
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    
    if (webhookSecret) {
      const signature = req.headers['x-razorpay-signature'] as string;
      const body = JSON.stringify(req.body);
      
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return res.status(400).json({ error: 'Invalid webhook signature' });
      }
    }

    const event = req.body;

    switch (event.event) {
      case 'payment.captured':
        const paymentId = event.payload.payment.entity.id;
        const orderId = event.payload.payment.entity.order_id;
        
        // Update booking if not already updated
        await supabase
          .from('bookings')
          .update({ status: 'confirmed' })
          .eq('payment_intent_id', orderId)
          .eq('status', 'pending');
        break;

      case 'payment.failed':
        const failedOrderId = event.payload.payment.entity.order_id;
        await supabase
          .from('bookings')
          .update({ status: 'cancelled' })
          .eq('payment_intent_id', failedOrderId);
        break;
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;
