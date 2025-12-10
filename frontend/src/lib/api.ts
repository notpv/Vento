import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().session?.access_token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().signOut()
    }
    return Promise.reject(error)
  }
)

// Event API
export const eventApi = {
  getAll: (params?: Record<string, string>) => 
    api.get('/events', { params }),
  
  getById: (id: string) => 
    api.get(`/events/${id}`),
  
  create: (data: any) => 
    api.post('/events', data),
  
  update: (id: string, data: any) => 
    api.patch(`/events/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/events/${id}`),
  
  getMyEvents: () => 
    api.get('/events/organizer/my-events'),
  
  getAnalytics: (id: string) => 
    api.get(`/events/${id}/analytics`),
}

// Alias for backward compatibility
export const eventsApi = eventApi

// Booking API
export const bookingApi = {
  getMyBookings: () => 
    api.get('/bookings/my-bookings'),
  
  getById: (id: string) => 
    api.get(`/bookings/${id}`),
  
  create: (data: any) => 
    api.post('/bookings', data),
  
  cancel: (id: string) => 
    api.patch(`/bookings/${id}/cancel`),
  
  verify: (bookingId: string) => 
    api.post('/bookings/verify', { booking_id: bookingId }),
  
  getEventBookings: (eventId: string) => 
    api.get(`/bookings/event/${eventId}`),
}

// Alias for backward compatibility
export const bookingsApi = bookingApi

// AI API
export const aiApi = {
  search: (query: string) => 
    api.post('/ai/search', { query }),
  
  generate: (data: { prompt: string; category?: string }) => 
    api.post('/ai/generate-event', data),
  
  generateEvent: (prompt: string, category?: string) => 
    api.post('/ai/generate-event', { prompt, category }),
  
  chat: (message: string, eventId: string, conversationHistory?: any[]) => 
    api.post('/ai/chat', { message, eventId, conversationHistory }),
  
  // General chat without eventId - for global Eve assistant
  generalChat: (message: string, conversationHistory?: any[]) => 
    api.post('/ai/general-chat', { message, conversationHistory }),
  
  generateTags: (title: string, description: string, category?: string) => 
    api.post('/ai/generate-tags', { title, description, category }),
  
  // New AI features
  getRecommendations: (preferences?: any, limit?: number) => 
    api.post('/ai/recommendations', { preferences, limit }),
  
  analyzeFeedback: (eventId: string, feedbackList: { text: string; rating?: number }[]) => 
    api.post('/ai/analyze-feedback', { eventId, feedbackList }),
  
  generateSocialContent: (eventId: string) => 
    api.post('/ai/generate-social', { eventId }),
}

// Payment API
export const paymentApi = {
  createCheckout: (eventId: string, ticketId: string, quantity: number) => 
    api.post('/payments/create-checkout', { event_id: eventId, ticket_id: ticketId, quantity }),
  
  verifyPayment: (sessionId: string) => 
    api.get(`/payments/verify/${sessionId}`),
  
  requestRefund: (bookingId: string) => 
    api.post(`/payments/refund/${bookingId}`),
}

// Ticket API
export const ticketApi = {
  getEventTickets: (eventId: string) => 
    api.get(`/tickets/event/${eventId}`),
  
  create: (data: any) => 
    api.post('/tickets', data),
  
  update: (id: string, data: any) => 
    api.patch(`/tickets/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/tickets/${id}`),
}

// Auth API
export const authApi = {
  signup: (data: { email: string; password: string; name?: string; role?: string }) => 
    api.post('/auth/signup', data),
  
  signin: (data: { email: string; password: string }) => 
    api.post('/auth/signin', data),
  
  signout: () => 
    api.post('/auth/signout'),
  
  getProfile: () => 
    api.get('/auth/me'),
  
  updateProfile: (data: any) => 
    api.patch('/auth/me', data),
  
  requestOrganizer: () => 
    api.post('/auth/request-organizer'),
}

// Review API
export const reviewApi = {
  getEventReviews: (eventId: string, params?: { page?: number; limit?: number; sort?: string }) =>
    api.get(`/reviews/event/${eventId}`, { params }),
  
  create: (data: { event_id: string; rating: number; title?: string; content?: string; would_recommend?: boolean }) =>
    api.post('/reviews', data),
  
  update: (id: string, data: { rating?: number; title?: string; content?: string; would_recommend?: boolean }) =>
    api.patch(`/reviews/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/reviews/${id}`),
  
  markHelpful: (id: string) =>
    api.post(`/reviews/${id}/helpful`),
  
  getMyReview: (eventId: string) =>
    api.get(`/reviews/my-review/${eventId}`),
}

// Waitlist API
export const waitlistApi = {
  join: (data: { event_id: string; ticket_id?: string; quantity?: number; notes?: string }) =>
    api.post('/waitlist/join', data),
  
  leave: (eventId: string) =>
    api.delete(`/waitlist/leave/${eventId}`),
  
  getStatus: (eventId: string) =>
    api.get(`/waitlist/status/${eventId}`),
  
  getMyWaitlists: () =>
    api.get('/waitlist/my-waitlists'),
  
  // Organizer endpoints
  getEventWaitlist: (eventId: string) =>
    api.get(`/waitlist/event/${eventId}`),
  
  notifyWaitlist: (eventId: string, count?: number) =>
    api.post(`/waitlist/notify/${eventId}`, { count }),
}

export default api
