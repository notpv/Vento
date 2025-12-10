import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, Ticket, ArrowRight, Calendar, MapPin, Clock } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { paymentApi, bookingApi } from '../lib/api'
import type { Booking } from '../types'

export default function BookingSuccess() {
  const [searchParams] = useSearchParams()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const sessionId = searchParams.get('session_id')
  const bookingId = searchParams.get('booking_id')

  useEffect(() => {
    if (sessionId) {
      verifyPayment()
    } else if (bookingId) {
      fetchBooking()
    } else {
      setIsLoading(false)
    }
  }, [sessionId, bookingId])

  const verifyPayment = async () => {
    try {
      const response = await paymentApi.verifyPayment(sessionId!)
      if (response.data.status === 'success') {
        setBooking(response.data.booking)
      }
    } catch (error) {
      console.error('Failed to verify payment:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchBooking = async () => {
    try {
      const response = await bookingApi.getById(bookingId!)
      setBooking(response.data.booking)
    } catch (error) {
      console.error('Failed to fetch booking:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Confirming your booking...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-lg w-full"
      >
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-8 py-8 text-center text-white">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center"
            >
              <CheckCircle className="w-12 h-12 text-white" />
            </motion.div>
            <h1 className="text-2xl md:text-3xl font-montserrat font-bold mb-2">Booking Confirmed!</h1>
            <p className="text-teal-100">
              Your ticket has been booked successfully
            </p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* QR Code */}
            <div className="flex justify-center mb-8">
              <div className="bg-white p-4 rounded-xl border-2 border-gray-100 shadow-sm">
                <QRCodeSVG 
                  value={bookingId || booking?.id || 'TICKET'} 
                  size={160}
                  level="H"
                  includeMargin={false}
                />
              </div>
            </div>

            {/* Booking Details */}
            {booking && (
              <div className="space-y-4 mb-8">
                {/* Event Info */}
                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                  <h3 className="font-bold text-lg text-gray-900 mb-3">{booking.events?.title || 'Event'}</h3>
                  
                  <div className="space-y-2">
                    {booking.events?.date && (
                      <div className="flex items-center gap-3 text-gray-600">
                        <Calendar className="w-4 h-4 text-teal-500 flex-shrink-0" />
                        <span className="text-sm">
                          {new Date(booking.events.date).toLocaleDateString('en-IN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    )}
                    
                    {booking.events?.time && (
                      <div className="flex items-center gap-3 text-gray-600">
                        <Clock className="w-4 h-4 text-teal-500 flex-shrink-0" />
                        <span className="text-sm">{booking.events.time}</span>
                      </div>
                    )}
                    
                    {booking.events?.venue && (
                      <div className="flex items-center gap-3 text-gray-600">
                        <MapPin className="w-4 h-4 text-teal-500 flex-shrink-0" />
                        <span className="text-sm">{booking.events.venue}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ticket Details */}
                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <span className="text-gray-500 text-sm">Ticket Type</span>
                    <span className="font-medium text-gray-900">{booking.tickets?.name || 'Standard'}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-500 text-sm">Quantity</span>
                    <span className="font-medium text-gray-900">{booking.quantity}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-500 text-sm">Booking ID</span>
                    <span className="font-mono text-sm text-gray-700">{(booking.id || '').slice(0, 8).toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-gray-700 font-medium">Total Paid</span>
                    <span className="font-bold text-xl text-teal-600">₹{booking.total_amount?.toLocaleString('en-IN') || '0'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* No booking data fallback */}
            {!booking && (
              <div className="text-center mb-8 py-4">
                <p className="text-gray-500">Check your email for booking details.</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 px-1">
              <Link 
                to="/my-tickets" 
                className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 rounded-xl"
              >
                <Ticket className="w-5 h-5" />
                View My Tickets
              </Link>
              <Link 
                to="/events" 
                className="btn-secondary flex-1 flex items-center justify-center gap-2 py-3 rounded-xl"
              >
                Browse More
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

