import { Router, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// GST rate in India
const GST_RATE = 18; // 18%

interface InvoiceData {
  invoice_number: string;
  invoice_date: string;
  booking: {
    id: string;
    quantity: number;
    total_amount: number;
    created_at: string;
  };
  event: {
    title: string;
    date: string;
    location_data: any;
    organizer: {
      name: string;
      email: string;
      gstin?: string;
      address?: string;
    };
  };
  ticket: {
    name: string;
    price: number;
  };
  customer: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
  };
  breakdown: {
    subtotal: number;
    cgst: number;
    sgst: number;
    igst: number;
    total: number;
    gst_type: 'intra-state' | 'inter-state';
  };
  payment: {
    method: string;
    transaction_id?: string;
    status: string;
  };
}

// Generate invoice number
function generateInvoiceNumber(bookingId: string, date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const shortId = bookingId.substring(0, 8).toUpperCase();
  return `FTV/${year}${month}/${shortId}`;
}

// Calculate GST breakdown
function calculateGSTBreakdown(amount: number, isInterState: boolean = false) {
  const gstAmount = (amount * GST_RATE) / (100 + GST_RATE); // Extract GST from inclusive amount
  const subtotal = amount - gstAmount;
  
  if (isInterState) {
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      cgst: 0,
      sgst: 0,
      igst: Math.round(gstAmount * 100) / 100,
      total: amount,
      gst_type: 'inter-state' as const
    };
  }
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    cgst: Math.round((gstAmount / 2) * 100) / 100,
    sgst: Math.round((gstAmount / 2) * 100) / 100,
    igst: 0,
    total: amount,
    gst_type: 'intra-state' as const
  };
}

// Get invoice for a booking
router.get('/:bookingId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    // Fetch booking with all related data
    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        *,
        events(
          title,
          date,
          location_data,
          organizer_id,
          users!organizer_id(email, profile_data)
        ),
        tickets(name, price),
        users!user_id(email, profile_data)
      `)
      .eq('id', bookingId)
      .single();

    if (error || !booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // Check authorization
    const isOwner = booking.user_id === userId;
    const isOrganizer = booking.events?.organizer_id === userId;
    const isAdmin = req.user?.role === 'admin';

    if (!isOwner && !isOrganizer && !isAdmin) {
      res.status(403).json({ error: 'Not authorized to view this invoice' });
      return;
    }

    // Only generate invoice for confirmed/completed bookings
    if (booking.status !== 'confirmed' && booking.status !== 'completed') {
      res.status(400).json({ error: 'Invoice only available for confirmed bookings' });
      return;
    }

    const bookingDate = new Date(booking.created_at);
    const organizer = booking.events?.users;
    const customer = booking.users;
    const ticket = booking.tickets;

    // Determine if inter-state (simplified - based on city comparison)
    const eventCity = booking.events?.location_data?.city?.toLowerCase() || '';
    const customerCity = customer?.profile_data?.city?.toLowerCase() || '';
    const isInterState = eventCity !== customerCity && customerCity !== '';

    const gstBreakdown = calculateGSTBreakdown(booking.total_amount, isInterState);

    const invoiceData: InvoiceData = {
      invoice_number: generateInvoiceNumber(bookingId, bookingDate),
      invoice_date: bookingDate.toISOString(),
      booking: {
        id: booking.id,
        quantity: booking.quantity || 1,
        total_amount: booking.total_amount,
        created_at: booking.created_at
      },
      event: {
        title: booking.events?.title || 'Event',
        date: booking.events?.date,
        location_data: booking.events?.location_data,
        organizer: {
          name: organizer?.profile_data?.name || organizer?.profile_data?.business_name || 'Organizer',
          email: organizer?.email || '',
          gstin: organizer?.profile_data?.gstin,
          address: organizer?.profile_data?.address
        }
      },
      ticket: {
        name: ticket?.name || 'General Admission',
        price: ticket?.price || booking.total_amount
      },
      customer: {
        name: customer?.profile_data?.name || 'Customer',
        email: customer?.email || '',
        phone: customer?.profile_data?.phone,
        address: customer?.profile_data?.address
      },
      breakdown: gstBreakdown,
      payment: {
        method: booking.payment_intent_id ? 'Online Payment' : 'Free',
        transaction_id: booking.payment_intent_id,
        status: booking.status
      }
    };

    res.json(invoiceData);
  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({ error: 'Failed to generate invoice' });
  }
});

// Generate invoice HTML (for PDF generation)
router.get('/:bookingId/html', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    // Fetch booking data
    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        *,
        events(title, date, location_data, users!organizer_id(email, profile_data)),
        tickets(name, price),
        users!user_id(email, profile_data)
      `)
      .eq('id', bookingId)
      .single();

    if (error || !booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // Authorization check
    if (booking.user_id !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized' });
      return;
    }

    const bookingDate = new Date(booking.created_at);
    const invoiceNumber = generateInvoiceNumber(bookingId, bookingDate);
    const gst = calculateGSTBreakdown(booking.total_amount);
    
    const organizer = booking.events?.users;
    const customer = booking.users;
    const eventLocation = booking.events?.location_data;

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; line-height: 1.6; padding: 40px; max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: start; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #0d9488; }
    .logo { font-size: 32px; font-weight: bold; color: #0d9488; }
    .invoice-info { text-align: right; }
    .invoice-number { font-size: 24px; font-weight: bold; color: #0d9488; }
    .invoice-date { color: #666; margin-top: 5px; }
    .parties { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .party { width: 45%; }
    .party-title { font-size: 12px; text-transform: uppercase; color: #666; margin-bottom: 10px; letter-spacing: 1px; }
    .party-name { font-size: 18px; font-weight: bold; margin-bottom: 5px; }
    .party-detail { color: #666; font-size: 14px; }
    .event-box { background: linear-gradient(135deg, #f0fdfa 0%, #e0f2fe 100%); padding: 20px; border-radius: 8px; margin-bottom: 30px; }
    .event-title { font-size: 18px; font-weight: bold; color: #0d9488; }
    .event-meta { color: #666; margin-top: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    th { background: #0d9488; color: white; padding: 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    td { padding: 12px; border-bottom: 1px solid #eee; }
    .amount { text-align: right; }
    .subtotal-row td { border-top: 2px solid #eee; font-weight: 500; }
    .total-row { background: #f0fdfa; }
    .total-row td { font-size: 18px; font-weight: bold; color: #0d9488; border-top: 2px solid #0d9488; }
    .gst-info { background: #fef3c7; padding: 15px; border-radius: 8px; margin-bottom: 30px; font-size: 14px; }
    .footer { text-align: center; padding-top: 30px; border-top: 1px solid #eee; color: #666; font-size: 12px; }
    .qr-section { text-align: center; margin: 30px 0; }
    .terms { margin-top: 30px; padding: 20px; background: #f9fafb; border-radius: 8px; font-size: 12px; color: #666; }
    .terms-title { font-weight: bold; margin-bottom: 10px; color: #333; }
    @media print { body { padding: 20px; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">Festiv</div>
      <p style="color: #666; font-size: 12px; margin-top: 5px;">India's AI-Powered Event Platform</p>
    </div>
    <div class="invoice-info">
      <div class="invoice-number">${invoiceNumber}</div>
      <div class="invoice-date">Date: ${bookingDate.toLocaleDateString('en-IN', { dateStyle: 'long' })}</div>
    </div>
  </div>

  <div class="parties">
    <div class="party">
      <div class="party-title">From (Organizer)</div>
      <div class="party-name">${organizer?.profile_data?.name || organizer?.profile_data?.business_name || 'Event Organizer'}</div>
      <div class="party-detail">${organizer?.email || ''}</div>
      ${organizer?.profile_data?.gstin ? `<div class="party-detail">GSTIN: ${organizer.profile_data.gstin}</div>` : ''}
      ${organizer?.profile_data?.address ? `<div class="party-detail">${organizer.profile_data.address}</div>` : ''}
    </div>
    <div class="party">
      <div class="party-title">To (Customer)</div>
      <div class="party-name">${customer?.profile_data?.name || 'Customer'}</div>
      <div class="party-detail">${customer?.email || ''}</div>
      ${customer?.profile_data?.phone ? `<div class="party-detail">Phone: ${customer.profile_data.phone}</div>` : ''}
    </div>
  </div>

  <div class="event-box">
    <div class="event-title">${booking.events?.title || 'Event'}</div>
    <div class="event-meta">
      📅 ${new Date(booking.events?.date).toLocaleDateString('en-IN', { dateStyle: 'full' })} 
      ${eventLocation?.city ? `• 📍 ${eventLocation.venue_name || ''}, ${eventLocation.city}` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Qty</th>
        <th class="amount">Unit Price</th>
        <th class="amount">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <strong>${booking.tickets?.name || 'General Admission'}</strong><br>
          <span style="color: #666; font-size: 12px;">Ticket for ${booking.events?.title}</span>
        </td>
        <td>${booking.quantity || 1}</td>
        <td class="amount">₹${((booking.tickets?.price || booking.total_amount) / (booking.quantity || 1)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="amount">₹${gst.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
      <tr class="subtotal-row">
        <td colspan="3" class="amount">Subtotal</td>
        <td class="amount">₹${gst.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
      ${gst.gst_type === 'intra-state' ? `
      <tr>
        <td colspan="3" class="amount">CGST @ 9%</td>
        <td class="amount">₹${gst.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
      <tr>
        <td colspan="3" class="amount">SGST @ 9%</td>
        <td class="amount">₹${gst.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
      ` : `
      <tr>
        <td colspan="3" class="amount">IGST @ 18%</td>
        <td class="amount">₹${gst.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
      `}
      <tr class="total-row">
        <td colspan="3" class="amount">Total</td>
        <td class="amount">₹${gst.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
    </tbody>
  </table>

  <div class="gst-info">
    <strong>GST Details:</strong> This is a GST-compliant tax invoice. 
    ${gst.gst_type === 'intra-state' 
      ? 'CGST & SGST applied for intra-state supply.' 
      : 'IGST applied for inter-state supply.'}
    SAC Code: 998559 (Event Management Services)
  </div>

  <div class="terms">
    <div class="terms-title">Terms & Conditions</div>
    <ul style="padding-left: 20px;">
      <li>This is an electronically generated invoice and is valid without signature.</li>
      <li>Payment has been received via ${booking.payment_intent_id ? 'Online Payment' : 'Free Entry'}.</li>
      <li>For refund policy, please refer to the event page or contact the organizer.</li>
      <li>Transaction ID: ${booking.payment_intent_id || 'N/A'}</li>
    </ul>
  </div>

  <div class="footer">
    <p>Thank you for booking with Festiv!</p>
    <p style="margin-top: 10px;">Questions? Contact support@festiv.app</p>
    <p style="margin-top: 5px;">© ${new Date().getFullYear()} Festiv - India's AI-Powered Event Platform</p>
  </div>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    console.error('Generate invoice HTML error:', error);
    res.status(500).json({ error: 'Failed to generate invoice' });
  }
});

// Get all invoices for a user
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const { data: bookings, error } = await supabase
      .from('bookings')
      .select(`
        id,
        total_amount,
        status,
        created_at,
        events(title, date)
      `)
      .eq('user_id', userId)
      .in('status', ['confirmed', 'completed'])
      .order('created_at', { ascending: false });

    if (error) throw error;

    const invoices = (bookings || []).map(booking => {
      const event = Array.isArray(booking.events) ? booking.events[0] : booking.events;
      return {
        booking_id: booking.id,
        invoice_number: generateInvoiceNumber(booking.id, new Date(booking.created_at)),
        event_title: event?.title,
        event_date: event?.date,
        amount: booking.total_amount,
        status: booking.status,
        date: booking.created_at
      };
    });

    res.json({ invoices });
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ error: 'Failed to get invoices' });
  }
});

export default router;
