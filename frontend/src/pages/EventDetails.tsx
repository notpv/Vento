import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Calendar, MapPin, Users, Clock, Tag, 
  Share2, MessageCircle, Ticket,
  ArrowLeft, Laptop, Code
} from 'lucide-react'
import { eventApi, ticketApi, paymentApi } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import type { Event, Ticket as TicketType } from '../types'
import toast from 'react-hot-toast'
import AIChatbot from '../components/AI/AIChatbot'

export default function EventDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  
  const [event, setEvent] = useState<Event | null>(null)
  const [tickets, setTickets] = useState<TicketType[]>([])
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isBooking, setIsBooking] = useState(false)
  const [showChatbot, setShowChatbot] = useState(false)

  useEffect(() => {
    if (id) {
      fetchEventDetails()
    }
  }, [id])

  const fetchEventDetails = async () => {
    setIsLoading(true)
    try {
      const response = await eventApi.getById(id!)
      setEvent(response.data.event)
      
      // Fetch tickets
      const ticketResponse = await ticketApi.getEventTickets(id!)
      setTickets(ticketResponse.data.tickets || [])
      
      if (ticketResponse.data.tickets?.length > 0) {
        setSelectedTicket(ticketResponse.data.tickets[0])
      }
    } catch (error) {
      console.error('Failed to fetch event:', error)
      // Demo data
      setEvent({
        id: id!,
        organizer_id: 'demo',
        title: 'AI & Machine Learning Workshop',
        description: `Join us for an intensive workshop on Artificial Intelligence and Machine Learning!

## What You'll Learn
- Introduction to Machine Learning concepts
- Hands-on experience with Python and TensorFlow
- Building your first neural network
- Real-world AI applications

## Who Should Attend
This workshop is perfect for developers, data enthusiasts, and anyone curious about AI. Basic programming knowledge is recommended but not required.

## Schedule
- 9:00 AM - Registration & Networking
- 10:00 AM - Introduction to AI/ML
- 12:00 PM - Lunch Break
- 1:00 PM - Hands-on Coding Session
- 4:00 PM - Project Showcase
- 5:00 PM - Q&A and Networking

Lunch and refreshments will be provided!`,
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000).toISOString(),
        location_type: 'physical',
        location_data: { 
          city: 'Bangalore', 
          venue_name: 'Tech Hub Conference Center',
          address: '123 Innovation Street, Koramangala'
        },
        price: 499,
        capacity: 100,
        category: 'tech',
        status: 'published',
        tags: ['ai', 'machine-learning', 'python', 'workshop'],
        meta_data: {
          prerequisites: ['Basic programming knowledge', 'Laptop required'],
          tech_stack: ['Python', 'TensorFlow', 'Jupyter Notebook'],
          laptop_required: true,
          difficulty_level: 'beginner'
        },
        banner_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200',
        booked_count: 45,
        spots_left: 55,
        users: {
          id: 'demo',
          email: 'organizer@vento.com',
          profile_data: { name: 'Tech Events India' }
        }
      })
      setTickets([
        {
          id: 'ticket-1',
          event_id: id!,
          type: 'early_bird',
          name: 'Early Bird',
          price: 399,
          quantity: 30,
          sold: 30,
          description: 'Limited early bird pricing',
          is_sold_out: true,
          available: 0
        },
        {
          id: 'ticket-2',
          event_id: id!,
          type: 'general',
          name: 'General Admission',
          price: 499,
          quantity: 50,
          sold: 15,
          description: 'Standard entry with all benefits',
          benefits: ['Workshop access', 'Lunch included', 'Certificate'],
          is_sold_out: false,
          available: 35
        },
        {
          id: 'ticket-3',
          event_id: id!,
          type: 'vip',
          name: 'VIP Pass',
          price: 999,
          quantity: 20,
          sold: 5,
          description: 'Premium experience with extra perks',
          benefits: ['Workshop access', 'Lunch included', 'Certificate', 'Front row seating', '1:1 mentoring session'],
          is_sold_out: false,
          available: 15
        }
      ])
      setSelectedTicket({
        id: 'ticket-2',
        event_id: id!,
        type: 'general',
        name: 'General Admission',
        price: 499,
        quantity: 50,
        sold: 15,
        available: 35
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleBooking = async () => {
    if (!user) {
      toast.error('Please login to book tickets')
      navigate('/login', { state: { from: `/events/${id}` } })
      return
    }

    if (!selectedTicket) {
      toast.error('Please select a ticket type')
      return
    }

    setIsBooking(true)
    try {
      if (selectedTicket.price === 0) {
        // Free event - direct booking
        toast.success('Ticket booked successfully!')
        navigate('/my-tickets')
      } else {
        // Paid event - redirect to Stripe
        const response = await paymentApi.createCheckout(
          event!.id,
          selectedTicket.id,
          quantity
        )
        
        if (response.data.url) {
          window.location.href = response.data.url
        }
      }
    } catch (error) {
      console.error('Booking failed:', error)
      toast.error('Failed to book ticket. Please try again.')
    } finally {
      setIsBooking(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="h-96 skeleton rounded-2xl mb-8" />
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-8 skeleton w-3/4" />
              <div className="h-4 skeleton w-1/2" />
              <div className="h-64 skeleton rounded-xl" />
            </div>
            <div className="h-96 skeleton rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Event not found</h2>
          <button onClick={() => navigate('/events')} className="btn-primary">
            Browse Events
          </button>
        </div>
      </div>
    )
  }

  const metaData = event.meta_data as any

  return (
    <div className="min-h-screen pb-20">
      {/* Banner */}
      <div className="relative h-[40vh] min-h-[300px]">
        {event.banner_url ? (
          <img
            src={event.banner_url}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${event.category === 'tech' ? 'from-primary-500 to-blue-600' : 'from-accent-500 to-pink-600'}`} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/50 to-transparent" />
        
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-6 p-2 glass rounded-full hover:bg-dark-700/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        
        {/* Share button */}
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href)
            toast.success('Link copied!')
          }}
          className="absolute top-6 right-6 p-2 glass rounded-full hover:bg-dark-700/50 transition-colors"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-20 relative z-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2"
          >
            {/* Header */}
            <div className="card mb-6">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`tag ${event.category === 'tech' ? 'tag-tech' : 'tag-social'}`}>
                  {event.category}
                </span>
                {event.location_type === 'virtual' && (
                  <span className="tag tag-info">🌐 Online</span>
                )}
                {event.location_type === 'hybrid' && (
                  <span className="tag tag-info">🔄 Hybrid</span>
                )}
              </div>
              
              <h1 className="text-3xl md:text-4xl font-montserrat font-bold mb-4">
                {event.title}
              </h1>

              <div className="flex items-center gap-4 text-dark-400 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary-500 to-accent-500 flex items-center justify-center">
                    <span className="text-white font-bold">
                      {event.users?.profile_data?.name?.[0] || 'O'}
                    </span>
                  </div>
                  <div>
                    <p className="text-dark-200 font-medium">
                      {event.users?.profile_data?.name || 'Organizer'}
                    </p>
                    <p className="text-sm">Organizer</p>
                  </div>
                </div>
              </div>

              {/* Quick Info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-xl">
                  <Calendar className="w-5 h-5 text-primary-400" />
                  <div>
                    <p className="text-sm text-dark-400">Date</p>
                    <p className="font-medium">{formatDate(event.date)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-xl">
                  <Clock className="w-5 h-5 text-primary-400" />
                  <div>
                    <p className="text-sm text-dark-400">Time</p>
                    <p className="font-medium">{formatTime(event.date)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-xl">
                  <MapPin className="w-5 h-5 text-primary-400" />
                  <div>
                    <p className="text-sm text-dark-400">Location</p>
                    <p className="font-medium">
                      {event.location_data?.venue_name || event.location_data?.city || 'Online'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 bg-dark-800/50 rounded-xl">
                  <Users className="w-5 h-5 text-primary-400" />
                  <div>
                    <p className="text-sm text-dark-400">Capacity</p>
                    <p className="font-medium">
                      {event.spots_left ?? event.capacity} spots left
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="card mb-6">
              <h2 className="text-xl font-montserrat font-bold mb-4">About This Event</h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-dark-300 whitespace-pre-line">{event.description}</p>
              </div>
            </div>

            {/* Tech Event Meta Data */}
            {event.category === 'tech' && metaData && (
              <div className="card mb-6">
                <h2 className="text-xl font-montserrat font-bold mb-4">Event Details</h2>
                <div className="space-y-4">
                  {metaData.tech_stack && metaData.tech_stack.length > 0 && (
                    <div>
                      <p className="text-dark-400 mb-2 flex items-center gap-2">
                        <Code className="w-4 h-4" /> Tech Stack
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {metaData.tech_stack.map((tech: string) => (
                          <span key={tech} className="tag tag-tech">{tech}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {metaData.prerequisites && metaData.prerequisites.length > 0 && (
                    <div>
                      <p className="text-dark-400 mb-2">Prerequisites</p>
                      <ul className="list-disc list-inside text-dark-300">
                        {metaData.prerequisites.map((prereq: string) => (
                          <li key={prereq}>{prereq}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {metaData.laptop_required && (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <Laptop className="w-4 h-4" />
                      <span>Laptop Required</span>
                    </div>
                  )}
                  
                  {metaData.difficulty_level && (
                    <div>
                      <span className="text-dark-400">Difficulty: </span>
                      <span className={`capitalize ${
                        metaData.difficulty_level === 'beginner' ? 'text-green-400' :
                        metaData.difficulty_level === 'intermediate' ? 'text-yellow-400' :
                        'text-red-400'
                      }`}>
                        {metaData.difficulty_level}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tags */}
            {event.tags && event.tags.length > 0 && (
              <div className="card">
                <h2 className="text-xl font-montserrat font-bold mb-4">Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag) => (
                    <span key={tag} className="tag">
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Sidebar - Booking Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:sticky lg:top-24 h-fit"
          >
            <div className="card">
              <h3 className="text-xl font-montserrat font-bold mb-4">Get Tickets</h3>
              
              {/* Ticket Types */}
              <div className="space-y-3 mb-6">
                {tickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    onClick={() => !ticket.is_sold_out && setSelectedTicket(ticket)}
                    disabled={ticket.is_sold_out}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                      selectedTicket?.id === ticket.id
                        ? 'border-primary-500 bg-primary-500/10'
                        : ticket.is_sold_out
                        ? 'border-dark-700 opacity-50 cursor-not-allowed'
                        : 'border-dark-700 hover:border-dark-500'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold">{ticket.name}</span>
                      <span className="font-bold text-lg">
                        {ticket.price === 0 ? 'Free' : `₹${ticket.price}`}
                      </span>
                    </div>
                    {ticket.description && (
                      <p className="text-sm text-dark-400">{ticket.description}</p>
                    )}
                    {ticket.is_sold_out && (
                      <span className="text-red-400 text-sm">Sold Out</span>
                    )}
                    {!ticket.is_sold_out && ticket.available !== undefined && (
                      <span className="text-dark-500 text-sm">
                        {ticket.available} left
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Quantity */}
              {selectedTicket && !selectedTicket.is_sold_out && (
                <div className="mb-6">
                  <label className="input-label">Quantity</label>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-10 h-10 rounded-lg bg-dark-800 hover:bg-dark-700 flex items-center justify-center"
                    >
                      -
                    </button>
                    <span className="text-xl font-bold">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(10, quantity + 1))}
                      className="w-10 h-10 rounded-lg bg-dark-800 hover:bg-dark-700 flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Total */}
              {selectedTicket && (
                <div className="flex justify-between items-center mb-6 pt-4 border-t border-dark-700">
                  <span className="text-dark-400">Total</span>
                  <span className="text-2xl font-bold">
                    {selectedTicket.price === 0 ? 'Free' : `₹${selectedTicket.price * quantity}`}
                  </span>
                </div>
              )}

              {/* Book Button */}
              <button
                onClick={handleBooking}
                disabled={isBooking || !selectedTicket || selectedTicket.is_sold_out}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {isBooking ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Ticket className="w-5 h-5" />
                    {selectedTicket?.price === 0 ? 'Register Now' : 'Book Now'}
                  </>
                )}
              </button>

              {/* Location for physical events */}
              {event.location_type !== 'virtual' && event.location_data?.address && (
                <div className="mt-6 pt-6 border-t border-dark-700">
                  <h4 className="font-semibold mb-2">Venue</h4>
                  <p className="text-dark-400 text-sm">
                    {event.location_data.venue_name}<br />
                    {event.location_data.address}<br />
                    {event.location_data.city}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* AI Chatbot FAB */}
      <button
        onClick={() => setShowChatbot(!showChatbot)}
        className="fixed bottom-6 right-6 p-4 rounded-full bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all z-40"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* AI Chatbot */}
      {showChatbot && (
        <AIChatbot 
          eventId={event.id} 
          eventTitle={event.title}
          onClose={() => setShowChatbot(false)} 
        />
      )}
    </div>
  )
}
