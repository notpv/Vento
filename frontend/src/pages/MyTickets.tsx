import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Ticket, Calendar, MapPin, Clock, QrCode, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { bookingsApi } from '../lib/api'
import type { Booking } from '../types'

export default function MyTickets() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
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
        return 'bg-green-500/20 text-green-400'
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400'
      case 'cancelled':
        return 'bg-red-500/20 text-red-400'
      case 'used':
        return 'bg-dark-600 text-dark-400'
      default:
        return 'bg-dark-600 text-dark-400'
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="container max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-montserrat font-bold">My Tickets</h1>
              <p className="text-dark-400">Manage your event tickets</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-dark-800 rounded-xl p-1">
              {(['all', 'upcoming', 'past'] as const).map((option) => (
                <button
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                    filter === option
                      ? 'bg-primary-500 text-white'
                      : 'text-dark-400 hover:text-white'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Tickets List */}
          {filteredBookings.length === 0 ? (
            <div className="card text-center py-16">
              <Ticket className="w-16 h-16 text-dark-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No tickets found</h3>
              <p className="text-dark-400">
                {filter === 'all'
                  ? "You haven't booked any events yet."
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
                    className="card group hover:border-primary-500/50 transition-colors cursor-pointer"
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
                          <h3 className="text-lg font-semibold line-clamp-1">
                            {booking.events?.title}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(booking.status)}`}>
                            {booking.status}
                          </span>
                        </div>

                        <div className="space-y-2 text-sm text-dark-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {new Date(booking.events?.date || '').toLocaleDateString('en-IN', {
                                weekday: 'short',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>{booking.events?.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            <span className="line-clamp-1">{booking.events?.venue}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-dark-700">
                          <div>
                            <p className="text-xs text-dark-500">Ticket Type</p>
                            <p className="font-medium">{booking.tickets?.name}</p>
                          </div>
                          <div>
                            <p className="text-xs text-dark-500">Quantity</p>
                            <p className="font-medium">{booking.quantity}</p>
                          </div>
                          <div>
                            <p className="text-xs text-dark-500">Total</p>
                            <p className="font-medium text-primary-400">₹{booking.total_amount}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedBooking(booking)
                            }}
                            className="ml-auto flex items-center gap-2 text-primary-400 hover:text-primary-300 transition-colors"
                          >
                            <QrCode className="w-5 h-5" />
                            <span className="hidden sm:inline">View QR</span>
                          </button>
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
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedBooking(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="card max-w-sm w-full text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedBooking(null)}
                className="absolute top-4 right-4 p-2 rounded-lg hover:bg-dark-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-xl font-semibold mb-2">{selectedBooking.events?.title}</h3>
              <p className="text-dark-400 mb-6">
                {new Date(selectedBooking.events?.date || '').toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>

              <div className="bg-white p-6 rounded-xl inline-block mb-6">
                <QRCodeSVG
                  value={selectedBooking.id}
                  size={200}
                  level="H"
                  includeMargin
                />
              </div>

              <div className="text-sm text-dark-400 mb-4">
                <p>Ticket: {selectedBooking.tickets?.name}</p>
                <p>Quantity: {selectedBooking.quantity}</p>
              </div>

              <p className="text-xs text-dark-500">
                Show this QR code at the venue for entry
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
