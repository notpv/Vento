import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Star, ThumbsUp, User, Edit2, Trash2 } from 'lucide-react'
import { reviewApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

interface Review {
  id: string
  user_id: string
  event_id: string
  rating: number
  title?: string
  content?: string
  would_recommend?: boolean
  helpful_count: number
  created_at: string
  users?: {
    email: string
    profile_data?: { name?: string; avatar_url?: string }
  }
}

interface ReviewStats {
  average: number
  total: number
  distribution: Record<number, number>
}

interface EventReviewsProps {
  eventId: string
  eventDate: string
}

export default function EventReviews({ eventId, eventDate }: EventReviewsProps) {
  const { user, profile } = useAuthStore()
  const [reviews, setReviews] = useState<Review[]>([])
  const [stats, setStats] = useState<ReviewStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showWriteReview, setShowWriteReview] = useState(false)
  const [myReview, setMyReview] = useState<Review | null>(null)
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'lowest' | 'helpful'>('recent')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  
  // Review form state
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [wouldRecommend, setWouldRecommend] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingReview, setEditingReview] = useState<Review | null>(null)

  const isPastEvent = new Date(eventDate) < new Date()
  const isOrganizer = profile?.role === 'organizer' || profile?.role === 'admin'

  useEffect(() => {
    fetchReviews()
  }, [eventId, sortBy, page])

  useEffect(() => {
    if (user) {
      fetchMyReview()
    }
  }, [user, eventId])

  const fetchReviews = async () => {
    setIsLoading(true)
    try {
      const response = await reviewApi.getEventReviews(eventId, { 
        page, 
        limit: 10, 
        sort: sortBy 
      })
      setReviews(response.data.reviews || [])
      setStats(response.data.stats)
      setTotalPages(response.data.pagination.totalPages)
    } catch (error) {
      console.error('Failed to fetch reviews:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchMyReview = async () => {
    try {
      const response = await reviewApi.getMyReview(eventId)
      setMyReview(response.data.review)
    } catch (error) {
      console.error('Failed to fetch my review:', error)
    }
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error('Please login to write a review')
      return
    }

    setIsSubmitting(true)
    try {
      if (editingReview) {
        await reviewApi.update(editingReview.id, {
          rating,
          title: title || undefined,
          content: content || undefined,
          would_recommend: wouldRecommend,
        })
        toast.success('Review updated!')
      } else {
        await reviewApi.create({
          event_id: eventId,
          rating,
          title: title || undefined,
          content: content || undefined,
          would_recommend: wouldRecommend,
        })
        toast.success('Review submitted!')
      }
      
      setShowWriteReview(false)
      setEditingReview(null)
      resetForm()
      fetchReviews()
      fetchMyReview()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to submit review')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteReview = async (id: string) => {
    if (!confirm('Are you sure you want to delete your review?')) return

    try {
      await reviewApi.delete(id)
      toast.success('Review deleted')
      fetchReviews()
      setMyReview(null)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete review')
    }
  }

  const handleMarkHelpful = async (id: string) => {
    if (!user) {
      toast.error('Please login to mark reviews as helpful')
      return
    }

    try {
      await reviewApi.markHelpful(id)
      toast.success('Marked as helpful!')
      fetchReviews()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Already marked as helpful')
    }
  }

  const resetForm = () => {
    setRating(5)
    setTitle('')
    setContent('')
    setWouldRecommend(true)
  }

  const startEditReview = (review: Review) => {
    setEditingReview(review)
    setRating(review.rating)
    setTitle(review.title || '')
    setContent(review.content || '')
    setWouldRecommend(review.would_recommend ?? true)
    setShowWriteReview(true)
  }

  const renderStars = (count: number, interactive = false, size = 'w-5 h-5') => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type={interactive ? 'button' : undefined}
            onClick={interactive ? () => setRating(star) : undefined}
            className={interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''}
            disabled={!interactive}
          >
            <Star
              className={`${size} ${
                star <= count
                  ? 'text-amber-500 fill-amber-500'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="mt-8">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-xl font-montserrat font-bold text-gray-900 dark:text-white">Reviews & Ratings</h2>
          
          {isPastEvent && user && !myReview && !isOrganizer && (
            <button
              onClick={() => setShowWriteReview(true)}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg text-sm transition-colors"
            >
              Write a Review
            </button>
          )}
        </div>

        {/* Stats Overview */}
        {stats && stats.total > 0 && (
          <div className="flex flex-col sm:flex-row gap-6 p-4 bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 rounded-xl mb-6">
            <div className="text-center sm:text-left">
              <div className="text-4xl font-bold text-teal-600 dark:text-teal-400">{stats.average.toFixed(1)}</div>
              <div className="flex justify-center sm:justify-start mt-1">
                {renderStars(Math.round(stats.average))}
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{stats.total} reviews</p>
            </div>
            
            <div className="flex-1 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.distribution[star] || 0
                const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-sm w-3 text-gray-600 dark:text-gray-400">{star}</span>
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 w-8">{count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Sort Controls */}
        {reviews.length > 0 && (
          <div className="flex items-center gap-4 mb-4">
            <span className="text-gray-500 dark:text-gray-400 text-sm">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1 text-sm text-gray-900 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
            >
              <option value="recent">Most Recent</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
              <option value="helpful">Most Helpful</option>
            </select>
          </div>
        )}

        {/* Write Review Form */}
        <AnimatePresence>
          {showWriteReview && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <form onSubmit={handleSubmitReview} className="p-4 bg-teal-50 dark:bg-teal-900/20 border border-teal-100 dark:border-teal-800/50 rounded-xl space-y-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">{editingReview ? 'Edit Your Review' : 'Write Your Review'}</h3>
                
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Your Rating</label>
                  {renderStars(rating, true, 'w-8 h-8')}
                </div>

                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Title (optional)</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Your Review (optional)</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Share your experience at this event..."
                    rows={4}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 resize-none"
                    maxLength={1000}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="recommend"
                    checked={wouldRecommend}
                    onChange={(e) => setWouldRecommend(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-teal-600 focus:ring-teal-500"
                  />
                  <label htmlFor="recommend" className="text-sm text-gray-700 dark:text-gray-300">
                    I would recommend this event to others
                  </label>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : editingReview ? 'Update Review' : 'Submit Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWriteReview(false)
                      setEditingReview(null)
                      resetForm()
                    }}
                    className="px-4 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reviews List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-gray-200 dark:bg-gray-600 rounded-full" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-1/4 mb-2" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-1/6 mb-3" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-full mb-2" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-3/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
              <Star className="w-8 h-8 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-gray-600 dark:text-gray-400">No reviews yet</p>
            {!isPastEvent && (
              <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
                Reviews will be available after the event
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 rounded-xl"
              >
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0">
                    {review.users?.profile_data?.avatar_url ? (
                      <img
                        src={review.users.profile_data.avatar_url}
                        alt=""
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {review.users?.profile_data?.name || 'Anonymous'}
                      </span>
                      {review.would_recommend && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 px-2 py-0.5 rounded-full">
                          ✓ Recommends
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      {renderStars(review.rating, false, 'w-4 h-4')}
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {new Date(review.created_at).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    {review.title && (
                      <h4 className="font-medium mb-1 text-gray-900 dark:text-white">{review.title}</h4>
                    )}
                    
                    {review.content && (
                      <p className="text-gray-600 dark:text-gray-300 text-sm">{review.content}</p>
                    )}

                    <div className="flex items-center gap-4 mt-3">
                      <button
                        onClick={() => handleMarkHelpful(review.id)}
                        className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                        disabled={review.user_id === user?.id}
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span>Helpful ({review.helpful_count})</span>
                      </button>
                      
                      {user?.id === review.user_id && (
                        <>
                          <button
                            onClick={() => startEditReview(review)}
                            className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteReview(review.id)}
                            className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-gray-500 dark:text-gray-400">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

