import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Ticket, Calendar, MapPin, Clock, QrCode, X, AlertTriangle, ExternalLink, Download } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { bookingsApi } from '../lib/api'
import type { Booking } from '../types'
import toast from 'react-hot-toast'
import TicketDownload from '../components/Tickets/TicketDownload'

export default function MyTickets() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [cancelBooking, setCancelBooking] = useState<Booking | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all')

  useEffect(() => {
    fetchBookings()
  }, [])

  const fetchBookings = async () => {
    try {
      const response = await bookingsApi.getMyBookings()
      setBookings(response.data.bookings)
    } catch (error) {
      console.error('Failed to fetch bookings:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredBookings = bookings.filter((booking) => {
    if (filter === 'all') return true
    const eventDate = new Date(booking.events?.date || '')
    const now = new Date()
    if (filter === 'upcoming') return eventDate > now
    return eventDate < now
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-700'
      case 'pending':
        return 'bg-yellow-100 text-yellow-700'
      case 'cancelled':
        return 'bg-red-100 text-red-700'
      case 'used':
        return 'bg-gray-100 text-gray-600'
      default:
        return 'bg-gray-100 text-gray-600'
    }
  }

  // Calculate cancellation fee (10% of total amount)
  const calculateCancellationFee = (amount: number) => Math.round(amount * 0.10)
  const calculateRefundAmount = (amount: number) => amount - calculateCancellationFee(amount)

  // Check if booking can be cancelled (only upcoming events, not already cancelled)
  const canCancel = (booking: Booking) => {
    const eventDate = new Date(booking.events?.date || '')
    const now = new Date()
    return eventDate > now && booking.status === 'confirmed'
  }

  const handleCancelBooking = async () => {
    if (!cancelBooking) return
    
    setIsCancelling(true)
    try {
      await bookingsApi.cancel(cancelBooking.id)
      toast.success('Booking cancelled successfully. Refund will be processed within 5-7 business days.')
      setCancelBooking(null)
      fetchBookings() // Refresh bookings
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to cancel booking')
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-transparent">
        <div className="w-12 h-12 border-4 border-teal-600 dark:border-teal-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-transparent">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div className="text-center sm:text-left w-full sm:w-auto">
              <h1 className="text-3xl md:text-4xl font-montserrat font-bold text-gray-900 dark:text-white">My Tickets</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your event tickets and bookings</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-white dark:bg-gray-800 rounded-xl p-1.5 border border-gray-200 dark:border-gray-700 shadow-sm w-full sm:w-auto justify-center">
              {(['all', 'upcoming', 'past'] as const).map((option) => (
                <button
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 capitalize ${
                    filter === option
                      ? 'bg-teal-600 dark:bg-teal-500 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Tickets List */}
          {filteredBookings.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-center py-20 px-6">
              <div className="w-20 h-20 bg-teal-50 dark:bg-teal-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <Ticket className="w-10 h-10 text-teal-600 dark:text-teal-400" />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">No tickets found</h3>
              <p className="text-gray-600 dark:text-gray-400 max-w-sm mx-auto">
                {filter === 'all'
                  ? "You haven't booked any events yet. Start exploring events to book your first ticket!"
                  : `No ${filter} events found.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence>
                {filteredBookings.map((booking, index) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5 sm:p-6 group hover:border-teal-300 dark:hover:border-teal-600 hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-black/20 transition-all duration-200 cursor-pointer"
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <div className="flex flex-col md:flex-row gap-4">
                      {/* Event Image */}
                      <div className="w-full md:w-32 h-32 rounded-xl overflow-hidden flex-shrink-0">
                        <img
                          src={booking.events?.banner_url || '/placeholder-event.jpg'}
                          alt={booking.events?.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>

                      {/* Ticket Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                          <h3 className="text-lg font-semibold line-clamp-1 text-gray-900 dark:text-white">
                            {booking.events?.title}
                          </h3>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/events/${booking.event_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 text-sm font-medium"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">View Event</span>
                            </Link>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusColor(booking.status)}`}>
                              {booking.status}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                            <span>
                              {booking.events?.date ? new Date(booking.events.date).toLocaleDateString('en-IN', {
                                weekday: 'short',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              }) : 'Date TBA'}
                            </span>
                          </div>
                          {booking.events?.meta_data?.time && (
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                              <span>{booking.events.meta_data.time}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                            <span className="line-clamp-1">
                              {booking.events?.location_data?.city || 
                               booking.events?.location_data?.venue_name || 
                               (booking.events?.location_type === 'virtual' ? 'Online Event' : 'Location TBA')}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                          <div>
                            <p className="text-xs text-gray-400 dark:text-gray-500">Ticket Type</p>
                            <p className="font-medium text-gray-900 dark:text-white">{booking.tickets?.name}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 dark:text-gray-500">Quantity</p>
                            <p className="font-medium text-gray-900 dark:text-white">{booking.quantity}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 dark:text-gray-500">Total</p>
                            <p className="font-medium text-teal-600 dark:text-teal-400">₹{booking.total_amount}</p>
                          </div>
                          <div className="ml-auto flex items-center gap-2">
                            {canCancel(booking) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setCancelBooking(booking)
                                }}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                              >
                                <X className="w-4 h-4" />
                                <span className="hidden sm:inline">Cancel</span>
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedBooking(booking)
                              }}
                              className="flex items-center gap-2 text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                            >
                              <QrCode className="w-5 h-5" />
                              <span className="hidden sm:inline">View QR</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>

      {/* QR Code Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedBooking(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-2xl max-w-sm w-full text-center p-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedBooking(null)}
                className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>

              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">{selectedBooking.events?.title}</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {new Date(selectedBooking.events?.date || '').toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>

              <div className="bg-white p-6 rounded-xl border border-gray-200 dark:border-gray-600 inline-block mb-6">
                <QRCodeSVG
                  value={selectedBooking.id}
                  size={200}
                  level="H"
                  includeMargin
                />
              </div>

              <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                <p>Ticket: {selectedBooking.tickets?.name}</p>
                <p>Quantity: {selectedBooking.quantity}</p>
              </div>

              {/* Download PDF Button */}
              <TicketDownload
                ticket={{
                  id: selectedBooking.id,
                  bookingId: selectedBooking.id,
                  eventTitle: selectedBooking.events?.title || 'Event',
                  eventDate: selectedBooking.events?.date || new Date().toISOString(),
                  eventTime: selectedBooking.events?.date ? new Date(selectedBooking.events.date).toTimeString().slice(0, 5) : '00:00',
                  eventVenue: selectedBooking.events?.location_data?.venue_name || 'Venue',
                  eventAddress: selectedBooking.events?.location_data?.address || selectedBooking.events?.location_data?.city || 'Address',
                  ticketType: selectedBooking.tickets?.name || 'General',
                  quantity: selectedBooking.quantity || 1,
                  totalAmount: selectedBooking.total_amount || 0,
                  attendeeName: selectedBooking.users?.profile_data?.name || selectedBooking.users?.email?.split('@')[0] || 'Guest',
                  attendeeEmail: selectedBooking.users?.email || '',
                  ticketNumber: `VENTO-${selectedBooking.id.slice(0, 8).toUpperCase()}`,
                  qrCode: selectedBooking.id,
                }}
              />

              <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
                Show this QR code at the venue for entry
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cancel Booking Modal */}
      <AnimatePresence>
        {cancelBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !isCancelling && setCancelBooking(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-2xl max-w-md w-full p-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Cancel Booking</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">This action cannot be undone</p>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">{cancelBooking.events?.title}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {new Date(cancelBooking.events?.date || '').toLocaleDateString('en-IN', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-xl p-4 mb-6">
                <h4 className="font-medium text-amber-800 dark:text-amber-300 mb-2">Cancellation Fee Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Original Amount</span>
                    <span className="text-gray-900 dark:text-white">₹{cancelBooking.total_amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Cancellation Fee (10%)</span>
                    <span className="text-red-600 dark:text-red-400">-₹{calculateCancellationFee(cancelBooking.total_amount)}</span>
                  </div>
                  <hr className="border-amber-200 dark:border-amber-700/50" />
                  <div className="flex justify-between font-medium">
                    <span className="text-gray-900 dark:text-white">Refund Amount</span>
                    <span className="text-green-600 dark:text-green-400">₹{calculateRefundAmount(cancelBooking.total_amount)}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCancelBooking(null)}
                  disabled={isCancelling}
                  className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                >
                  Keep Booking
                </button>
                <button
                  onClick={handleCancelBooking}
                  disabled={isCancelling}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isCancelling ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    'Cancel Booking'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

