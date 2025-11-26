import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, Ticket, ArrowRight } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { paymentApi } from '../lib/api'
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
    } else {
      setIsLoading(false)
    }
  }, [sessionId])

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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-dark-400">Confirming your booking...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <div className="card text-center">
          {/* Success Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center"
          >
            <CheckCircle className="w-10 h-10 text-green-500" />
          </motion.div>

          <h1 className="text-2xl font-montserrat font-bold mb-2">Booking Confirmed!</h1>
          <p className="text-dark-400 mb-6">
            Your ticket has been booked successfully. Check your email for details.
          </p>

          {/* QR Code */}
          {(booking?.qr_code_string || bookingId) && (
            <div className="bg-white p-4 rounded-xl inline-block mb-6">
              <QRCodeSVG 
                value={bookingId || booking?.id || ''} 
                size={180}
                level="H"
              />
            </div>
          )}

          {/* Booking Details */}
          {booking && (
            <div className="bg-dark-800/50 rounded-xl p-4 mb-6 text-left">
              <h3 className="font-semibold mb-2">{booking.events?.title}</h3>
              <p className="text-sm text-dark-400">
                {new Date(booking.events?.date || '').toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              <div className="flex justify-between items-center mt-3 pt-3 border-t border-dark-700">
                <span className="text-dark-400">Ticket</span>
                <span className="font-medium">{booking.tickets?.name}</span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-dark-400">Quantity</span>
                <span className="font-medium">{booking.quantity}</span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-dark-400">Total Paid</span>
                <span className="font-bold text-primary-400">₹{booking.total_amount}</span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/my-tickets" className="btn-primary flex-1 flex items-center justify-center gap-2">
              <Ticket className="w-4 h-4" />
              View My Tickets
            </Link>
            <Link to="/events" className="btn-secondary flex-1 flex items-center justify-center gap-2">
              Browse More
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
