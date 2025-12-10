import { Router, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Historical no-show rates by event type
const NO_SHOW_RATES = {
  free: 0.40, // 40% no-show for free events
  low_price: 0.25, // Up to ₹500
  medium_price: 0.15, // ₹500-2000
  high_price: 0.08, // Above ₹2000
  virtual: 0.35, // Virtual events
  tech: 0.18, // Tech events
  social: 0.22, // Social events
};

// Get predictive analytics for an event
router.get('/event/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const userId = req.user?.id;

    // Fetch event with bookings
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select(`
        *,
        bookings(id, status, quantity, created_at),
        tickets(id, name, price, quantity, sold)
      `)
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Verify organizer owns the event
    if (event.organizer_id !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to view analytics for this event' });
      return;
    }

    // Calculate confirmed bookings
    const confirmedBookings = event.bookings?.filter((b: any) => 
      b.status === 'confirmed' || b.status === 'pending'
    ) || [];
    
    const totalRegistered = confirmedBookings.reduce((sum: number, b: any) => sum + (b.quantity || 1), 0);
    const cancelledBookings = event.bookings?.filter((b: any) => 
      b.status === 'cancelled' || b.status === 'refunded'
    ).length || 0;

    // Calculate no-show rate based on event characteristics
    let noShowRate = NO_SHOW_RATES.medium_price;
    
    if (event.price === 0) {
      noShowRate = NO_SHOW_RATES.free;
    } else if (event.price < 500) {
      noShowRate = NO_SHOW_RATES.low_price;
    } else if (event.price > 2000) {
      noShowRate = NO_SHOW_RATES.high_price;
    }

    // Adjust for event type
    if (event.location_type === 'virtual') {
      noShowRate = (noShowRate + NO_SHOW_RATES.virtual) / 2;
    }

    // Adjust for category
    const categoryRate = event.category === 'tech' ? NO_SHOW_RATES.tech : NO_SHOW_RATES.social;
    noShowRate = (noShowRate + categoryRate) / 2;

    // Calculate predicted attendance
    const predictedNoShows = Math.round(totalRegistered * noShowRate);
    const predictedAttendance = totalRegistered - predictedNoShows;
    const confidenceRange = Math.round(totalRegistered * 0.1); // ±10%

    // Calculate fill rate
    const capacity = event.capacity || 100;
    const fillRate = (totalRegistered / capacity) * 100;

    // Revenue calculations
    const totalTicketsSold = event.tickets?.reduce((sum: any, t: any) => sum + (t.sold || 0), 0) || 0;
    const currentRevenue = event.tickets?.reduce((sum: any, t: any) => 
      sum + ((t.sold || 0) * (t.price || 0)), 0
    ) || 0;
    const potentialRevenue = event.tickets?.reduce((sum: any, t: any) => 
      sum + (t.quantity * (t.price || 0)), 0
    ) || 0;

    // Registration trend (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentBookings = confirmedBookings.filter((b: any) => 
      new Date(b.created_at) >= sevenDaysAgo
    ).length;

    const previousBookings = confirmedBookings.filter((b: any) => {
      const date = new Date(b.created_at);
      const fourteenDaysAgo = new Date(sevenDaysAgo);
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 7);
      return date >= fourteenDaysAgo && date < sevenDaysAgo;
    }).length;

    const trendPercentage = previousBookings > 0 
      ? ((recentBookings - previousBookings) / previousBookings) * 100 
      : recentBookings > 0 ? 100 : 0;

    // Days until event
    const eventDate = new Date(event.date);
    const now = new Date();
    const daysUntilEvent = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // Recommendations
    const recommendations: string[] = [];
    
    if (fillRate < 30 && daysUntilEvent > 7) {
      recommendations.push('Consider promoting your event more aggressively - registration is low');
    }
    if (fillRate < 50 && daysUntilEvent <= 7) {
      recommendations.push('Urgent: Low registration with event approaching. Consider discounts or additional promotion');
    }
    if (noShowRate > 0.3) {
      recommendations.push('High expected no-show rate. Consider sending reminder emails');
    }
    if (event.price === 0 && totalRegistered > capacity * 0.8) {
      recommendations.push('Consider overbooking by 20-30% for free events due to high no-show rates');
    }
    if (cancelledBookings > totalRegistered * 0.1) {
      recommendations.push('Cancellation rate is high. Review event details or pricing');
    }
    if (trendPercentage > 50) {
      recommendations.push('Great momentum! Registrations are trending up');
    }

    // Daily registration breakdown
    const dailyRegistrations: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const count = confirmedBookings.filter((b: any) => 
        b.created_at.startsWith(dateStr)
      ).length;
      
      dailyRegistrations.push({ date: dateStr, count });
    }

    res.json({
      event_id: eventId,
      event_title: event.title,
      event_date: event.date,
      days_until_event: daysUntilEvent,
      
      capacity: {
        total: capacity,
        registered: totalRegistered,
        available: capacity - totalRegistered,
        fill_rate: Math.round(fillRate * 10) / 10
      },
      
      predictions: {
        expected_attendance: predictedAttendance,
        attendance_range: {
          low: Math.max(0, predictedAttendance - confidenceRange),
          high: Math.min(totalRegistered, predictedAttendance + confidenceRange)
        },
        no_show_rate: Math.round(noShowRate * 100),
        predicted_no_shows: predictedNoShows,
        confidence: totalRegistered > 50 ? 'high' : totalRegistered > 20 ? 'medium' : 'low'
      },
      
      revenue: {
        current: currentRevenue,
        potential: potentialRevenue,
        tickets_sold: totalTicketsSold,
        average_ticket_price: totalTicketsSold > 0 ? Math.round(currentRevenue / totalTicketsSold) : 0
      },
      
      trends: {
        registrations_last_7_days: recentBookings,
        trend_percentage: Math.round(trendPercentage),
        trend_direction: trendPercentage > 0 ? 'up' : trendPercentage < 0 ? 'down' : 'stable',
        daily_registrations: dailyRegistrations
      },
      
      bookings: {
        total: event.bookings?.length || 0,
        confirmed: confirmedBookings.length,
        cancelled: cancelledBookings,
        cancellation_rate: event.bookings?.length 
          ? Math.round((cancelledBookings / event.bookings.length) * 100) 
          : 0
      },
      
      recommendations,
      
      generated_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('Predictive analytics error:', error);
    res.status(500).json({ error: 'Failed to generate analytics' });
  }
});

// Get organizer dashboard summary
router.get('/dashboard', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    // Fetch all events by this organizer
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select(`
        id, title, date, capacity, price, status,
        bookings(id, status, total_amount, quantity)
      `)
      .eq('organizer_id', userId);

    if (eventsError) throw eventsError;

    const now = new Date();
    
    // Separate upcoming and past events
    const upcomingEvents = events?.filter(e => new Date(e.date) > now) || [];
    const pastEvents = events?.filter(e => new Date(e.date) <= now) || [];

    // Calculate totals
    let totalRevenue = 0;
    let totalAttendees = 0;
    let totalCapacity = 0;
    
    events?.forEach(event => {
      event.bookings?.forEach((booking: any) => {
        if (booking.status === 'confirmed' || booking.status === 'completed') {
          totalRevenue += booking.total_amount || 0;
          totalAttendees += booking.quantity || 1;
        }
      });
      totalCapacity += event.capacity || 0;
    });

    // Average fill rate
    const avgFillRate = totalCapacity > 0 ? (totalAttendees / totalCapacity) * 100 : 0;

    // Monthly revenue trend (last 6 months)
    const monthlyRevenue: { month: string; revenue: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStr = date.toISOString().slice(0, 7); // YYYY-MM
      
      let monthRevenue = 0;
      events?.forEach(event => {
        event.bookings?.forEach((booking: any) => {
          if (booking.status === 'confirmed' && booking.created_at?.startsWith(monthStr)) {
            monthRevenue += booking.total_amount || 0;
          }
        });
      });
      
      monthlyRevenue.push({
        month: date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        revenue: monthRevenue
      });
    }

    res.json({
      summary: {
        total_events: events?.length || 0,
        upcoming_events: upcomingEvents.length,
        past_events: pastEvents.length,
        total_revenue: totalRevenue,
        total_attendees: totalAttendees,
        average_fill_rate: Math.round(avgFillRate)
      },
      
      upcoming: upcomingEvents.slice(0, 5).map(e => ({
        id: e.id,
        title: e.title,
        date: e.date,
        registrations: e.bookings?.filter((b: any) => b.status === 'confirmed').length || 0,
        capacity: e.capacity
      })),
      
      revenue_trend: monthlyRevenue,
      
      quick_stats: {
        events_this_month: events?.filter(e => {
          const eventDate = new Date(e.date);
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          return eventDate >= startOfMonth && eventDate <= endOfMonth;
        }).length || 0,
        
        revenue_this_month: monthlyRevenue[monthlyRevenue.length - 1]?.revenue || 0
      }
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({ error: 'Failed to get dashboard analytics' });
  }
});

export default router;
