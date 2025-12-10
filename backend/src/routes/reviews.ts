import { Router, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { authMiddleware, optionalAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get reviews for an event
router.get('/event/:eventId', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const { page = 1, limit = 10, sort = 'recent' } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Use supabaseAdmin to bypass RLS
    let query = supabaseAdmin
      .from('reviews')
      .select('*, users!user_id(email, profile_data)', { count: 'exact' })
      .eq('event_id', eventId)
      .eq('status', 'approved');

    // Sorting
    if (sort === 'recent') {
      query = query.order('created_at', { ascending: false });
    } else if (sort === 'highest') {
      query = query.order('rating', { ascending: false });
    } else if (sort === 'lowest') {
      query = query.order('rating', { ascending: true });
    } else if (sort === 'helpful') {
      query = query.order('helpful_count', { ascending: false });
    }

    query = query.range(offset, offset + Number(limit) - 1);

    const { data: reviews, error, count } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Calculate rating stats using supabaseAdmin
    const { data: stats } = await supabaseAdmin
      .from('reviews')
      .select('rating')
      .eq('event_id', eventId)
      .eq('status', 'approved');

    let ratingStats = {
      average: 0,
      total: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
    };

    if (stats && stats.length > 0) {
      const ratings = stats.map((r) => r.rating);
      ratingStats.total = ratings.length;
      ratingStats.average = ratings.reduce((a, b) => a + b, 0) / ratings.length;
      ratings.forEach((r) => {
        ratingStats.distribution[r] = (ratingStats.distribution[r] || 0) + 1;
      });
    }

    res.json({
      reviews,
      stats: ratingStats,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Create a review (must have attended the event)
router.post('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { event_id, rating, title, content, would_recommend } = req.body;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5' });
      return;
    }

    if (!event_id) {
      res.status(400).json({ error: 'Event ID is required' });
      return;
    }

    // Check if event exists and has passed (use supabaseAdmin to bypass RLS)
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('id, date, title, organizer_id')
      .eq('id', event_id)
      .single();

    if (eventError || !event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Check if user is the organizer of this event
    if (event.organizer_id === userId) {
      res.status(403).json({ error: 'Organizers cannot review their own events' });
      return;
    }

    // Check if event has passed
    if (new Date(event.date) > new Date()) {
      res.status(400).json({ error: 'You can only review events after they have ended' });
      return;
    }

    // Check if user has a booking for this event (use supabaseAdmin to bypass RLS)
    const { data: bookings, error: bookingError } = await supabaseAdmin
      .from('bookings')
      .select('id, status')
      .eq('user_id', userId)
      .eq('event_id', event_id)
      .eq('status', 'confirmed');

    console.log('Review booking check:', { userId, event_id, bookings, bookingError });

    if (bookingError || !bookings || bookings.length === 0) {
      res.status(403).json({ error: 'You can only review events you have attended. Make sure you have a confirmed booking for this event.' });
      return;
    }

    // Check if user has already reviewed this event
    const { data: existingReviews } = await supabaseAdmin
      .from('reviews')
      .select('id')
      .eq('user_id', userId)
      .eq('event_id', event_id);

    if (existingReviews && existingReviews.length > 0) {
      res.status(400).json({ error: 'You have already reviewed this event' });
      return;
    }

    // Create review (use supabaseAdmin to bypass RLS)
    const { data: review, error } = await supabaseAdmin
      .from('reviews')
      .insert({
        user_id: userId,
        event_id,
        rating,
        title: title || null,
        content: content || null,
        would_recommend: would_recommend ?? null,
        status: 'approved', // Auto-approve for now
        helpful_count: 0,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Create review error:', error);
      res.status(400).json({ error: error.message });
      return;
    }

    // Fetch user data separately for the response
    const { data: userData } = await supabaseAdmin
      .from('users')
      .select('email, profile_data')
      .eq('id', userId)
      .single();

    res.status(201).json({
      message: 'Review submitted successfully',
      review: {
        ...review,
        users: userData
      },
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

// Update a review
router.patch('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const { rating, title, content, would_recommend } = req.body;

    // Check if review exists and belongs to user
    const { data: existingReview } = await supabaseAdmin
      .from('reviews')
      .select('id, user_id')
      .eq('id', id)
      .single();

    if (!existingReview) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    if (existingReview.user_id !== userId) {
      res.status(403).json({ error: 'You can only edit your own reviews' });
      return;
    }

    // Validate rating if provided
    if (rating && (rating < 1 || rating > 5)) {
      res.status(400).json({ error: 'Rating must be between 1 and 5' });
      return;
    }

    const updateData: any = { updated_at: new Date().toISOString() };
    if (rating) updateData.rating = rating;
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (would_recommend !== undefined) updateData.would_recommend = would_recommend;

    const { data: review, error } = await supabaseAdmin
      .from('reviews')
      .update(updateData)
      .eq('id', id)
      .select('*, users!user_id(email, profile_data)')
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      message: 'Review updated successfully',
      review,
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// Delete a review
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const { id } = req.params;

    // Check if review exists
    const { data: existingReview } = await supabaseAdmin
      .from('reviews')
      .select('id, user_id')
      .eq('id', id)
      .single();

    if (!existingReview) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    // Only allow deletion by owner or admin
    if (existingReview.user_id !== userId && userRole !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own reviews' });
      return;
    }

    const { error } = await supabaseAdmin.from('reviews').delete().eq('id', id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// Mark review as helpful
router.post('/:id/helpful', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    // Check if review exists
    const { data: review } = await supabaseAdmin
      .from('reviews')
      .select('id, helpful_count, user_id')
      .eq('id', id)
      .single();

    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    // Can't mark your own review as helpful
    if (review.user_id === userId) {
      res.status(400).json({ error: "You can't mark your own review as helpful" });
      return;
    }

    // Check if user already marked this review as helpful
    const { data: existingVote } = await supabaseAdmin
      .from('review_helpful_votes')
      .select('id')
      .eq('user_id', userId)
      .eq('review_id', id)
      .single();

    if (existingVote) {
      res.status(400).json({ error: 'You have already marked this review as helpful' });
      return;
    }

    // Record the vote
    await supabaseAdmin.from('review_helpful_votes').insert({
      user_id: userId,
      review_id: id,
    });

    // Increment helpful count
    const { data: updatedReview, error } = await supabaseAdmin
      .from('reviews')
      .update({ helpful_count: (review.helpful_count || 0) + 1 })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      message: 'Marked as helpful',
      helpful_count: updatedReview.helpful_count,
    });
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({ error: 'Failed to mark review as helpful' });
  }
});

// Get user's review for an event
router.get('/my-review/:eventId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { eventId } = req.params;

    const { data: review, error } = await supabaseAdmin
      .from('reviews')
      .select('*')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single();

    if (error && error.code !== 'PGRST116') {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ review: review || null });
  } catch (error) {
    console.error('Get my review error:', error);
    res.status(500).json({ error: 'Failed to fetch review' });
  }
});

export default router;
