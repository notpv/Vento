import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CreditCard, 
  Smartphone, 
  Building2, 
  Wallet,
  Shield,
  Lock,
  CheckCircle,
  ArrowLeft,
  Loader2
} from 'lucide-react'
import { eventApi, ticketApi, bookingApi } from '../lib/api'
import toast from 'react-hot-toast'

type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet'
type PaymentStep = 'summary' | 'method' | 'otp' | 'processing' | 'success'

const paymentMethods = [
  { id: 'upi' as PaymentMethod, name: 'UPI', icon: Smartphone, description: 'GPay, PhonePe, Paytm' },
  { id: 'card' as PaymentMethod, name: 'Credit/Debit Card', icon: CreditCard, description: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking' as PaymentMethod, name: 'Net Banking', icon: Building2, description: 'All major banks' },
  { id: 'wallet' as PaymentMethod, name: 'Wallet', icon: Wallet, description: 'Paytm, Amazon Pay' },
]

export default function Payment() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  
  const eventId = searchParams.get('event_id')
  const ticketId = searchParams.get('ticket_id')
  const qty = parseInt(searchParams.get('quantity') || '1')
  
  const [step, setStep] = useState<PaymentStep>('summary')
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null)
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [event, setEvent] = useState<any>(null)
  const [ticket, setTicket] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [processingProgress, setProcessingProgress] = useState(0)
  
  const quantity = qty

  useEffect(() => {
    if (!eventId || !ticketId) {
      navigate('/events')
      return
    }
    fetchDetails()
  }, [eventId, ticketId])

  const fetchDetails = async () => {
    try {
      const [eventRes, ticketRes] = await Promise.all([
        eventApi.getById(eventId!),
        ticketApi.getEventTickets(eventId!)
      ])
      
      setEvent(eventRes.data.event)
      const foundTicket = ticketRes.data.tickets?.find((t: any) => t.id === ticketId)
      setTicket(foundTicket)
    } catch (error) {
      console.error('Failed to fetch details:', error)
      toast.error('Failed to load payment details')
    } finally {
      setIsLoading(false)
    }
  }

  const subtotal = ticket ? ticket.price * quantity : 0
  const convenienceFee = Math.round(subtotal * 0.02) // 2% convenience fee
  const gst = Math.round(convenienceFee * 0.18) // 18% GST on fee
  const total = subtotal + convenienceFee + gst

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return
    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)
      nextInput?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`)
      prevInput?.focus()
    }
  }

  const handleVerifyOtp = async () => {
    const otpValue = otp.join('')
    if (otpValue.length !== 6) {
      toast.error('Please enter complete OTP')
      return
    }
    
    setStep('processing')
    
    // Simulate payment processing
    const progressInterval = setInterval(() => {
      setProcessingProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval)
          return 100
        }
        return prev + 10
      })
    }, 200)

    // Create actual booking with payment confirmed
    try {
      const response = await bookingApi.create({
        event_id: eventId,
        ticket_id: ticketId,
        quantity: quantity,
        payment_confirmed: true
      })
      
      setTimeout(() => {
        clearInterval(progressInterval)
        navigate(`/booking-success?booking_id=${response.data.booking.id}`)
      }, 2500)
    } catch (error: any) {
      clearInterval(progressInterval)
      toast.error(error.response?.data?.error || 'Payment failed. Please try again.')
      setStep('method')
      setProcessingProgress(0)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!event || !ticket) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Payment details not found</p>
          <button onClick={() => navigate('/events')} className="btn-primary">
            Browse Events
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button 
            onClick={() => step === 'summary' ? navigate(-1) : setStep('summary')}
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Secure Payment</h1>
            <p className="text-gray-500 text-sm">Complete your booking</p>
          </div>
          <div className="ml-auto flex items-center gap-2 text-green-600">
            <Shield className="w-4 h-4" />
            <span className="text-sm font-medium">100% Secure</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {/* Step 1: Order Summary */}
              {step === 'summary' && (
                <motion.div
                  key="summary"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
                >
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
                  
                  {/* Event Info */}
                  <div className="flex gap-4 p-4 bg-gray-50 rounded-xl mb-6">
                    <img 
                      src={event.banner_url || '/placeholder-event.jpg'} 
                      alt={event.title}
                      className="w-20 h-20 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{event.title}</h3>
                      <p className="text-sm text-gray-500">
                        {new Date(event.date).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </p>
                      <p className="text-sm text-gray-500">{event.location_data?.city || event.venue}</p>
                    </div>
                  </div>

                  {/* Ticket Details */}
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ticket Type</span>
                      <span className="font-medium text-gray-900">{ticket.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Quantity</span>
                      <span className="font-medium text-gray-900">{quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Price per ticket</span>
                      <span className="font-medium text-gray-900">₹{ticket.price}</span>
                    </div>
                  </div>

                  <hr className="my-4" />

                  {/* Price Breakdown */}
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Subtotal ({quantity} × ₹{ticket.price})</span>
                      <span className="text-gray-900">₹{subtotal}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Convenience Fee (2%)</span>
                      <span className="text-gray-900">₹{convenienceFee}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">GST (18% on fee)</span>
                      <span className="text-gray-900">₹{gst}</span>
                    </div>
                    <hr />
                    <div className="flex justify-between text-lg font-bold">
                      <span className="text-gray-900">Total Amount</span>
                      <span className="text-teal-600">₹{total}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep('method')}
                    className="w-full mt-6 btn-primary py-3 text-lg"
                  >
                    Proceed to Payment
                  </button>
                </motion.div>
              )}

              {/* Step 2: Payment Method */}
              {step === 'method' && (
                <motion.div
                  key="method"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
                >
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Payment Method</h2>
                  
                  <div className="space-y-3">
                    {paymentMethods.map((method) => (
                      <button
                        key={method.id}
                        onClick={() => setSelectedMethod(method.id)}
                        className={`w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all ${
                          selectedMethod === method.id
                            ? 'border-teal-600 bg-teal-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`p-3 rounded-xl ${
                          selectedMethod === method.id ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600'
                        }`}>
                          <method.icon className="w-6 h-6" />
                        </div>
                        <div className="text-left flex-1">
                          <p className="font-medium text-gray-900">{method.name}</p>
                          <p className="text-sm text-gray-500">{method.description}</p>
                        </div>
                        {selectedMethod === method.id && (
                          <CheckCircle className="w-5 h-5 text-teal-600" />
                        )}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => selectedMethod && setStep('otp')}
                    disabled={!selectedMethod}
                    className="w-full mt-6 btn-primary py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Continue
                  </button>
                </motion.div>
              )}

              {/* Step 3: OTP Verification */}
              {step === 'otp' && (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-8 h-8 text-teal-600" />
                    </div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">Enter OTP</h2>
                    <p className="text-gray-500 text-sm">
                      We've sent a 6-digit code to your registered mobile number
                    </p>
                  </div>

                  {/* OTP Input */}
                  <div className="flex justify-center gap-3 mb-6">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        id={`otp-${index}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value.replace(/\D/g, ''))}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                      />
                    ))}
                  </div>

                  <p className="text-center text-sm text-gray-500 mb-6">
                    Didn't receive OTP?{' '}
                    <button className="text-teal-600 font-medium hover:underline">
                      Resend
                    </button>
                  </p>

                  <button
                    onClick={handleVerifyOtp}
                    disabled={otp.join('').length !== 6}
                    className="w-full btn-primary py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Verify & Pay ₹{total}
                  </button>

                  <p className="text-xs text-gray-400 text-center mt-4">
                    For demo purposes, enter any 6-digit code
                  </p>
                </motion.div>
              )}

              {/* Step 4: Processing */}
              {step === 'processing' && (
                <motion.div
                  key="processing"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-8"
                >
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 relative">
                      <div className="w-full h-full border-4 border-gray-200 rounded-full" />
                      <div 
                        className="absolute inset-0 border-4 border-teal-600 rounded-full"
                        style={{
                          clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%)`,
                          transform: `rotate(${processingProgress * 3.6}deg)`,
                          transformOrigin: 'center',
                        }}
                      />
                      <Loader2 className="w-10 h-10 text-teal-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Processing Payment</h2>
                    <p className="text-gray-500">Please wait while we confirm your payment...</p>
                    <div className="mt-6 w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${processingProgress}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-400 mt-2">Do not close this window</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sticky top-24">
              <h3 className="font-semibold text-gray-900 mb-4">Order Details</h3>
              
              <div className="flex gap-3 mb-4">
                <img 
                  src={event.banner_url || '/placeholder-event.jpg'} 
                  alt={event.title}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div>
                  <h4 className="font-medium text-gray-900 text-sm line-clamp-2">{event.title}</h4>
                  <p className="text-xs text-gray-500 mt-1">{ticket.name} × {quantity}</p>
                </div>
              </div>

              <hr className="my-4" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="text-gray-900">₹{subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Fees & Taxes</span>
                  <span className="text-gray-900">₹{convenienceFee + gst}</span>
                </div>
                <hr />
                <div className="flex justify-between font-bold text-base">
                  <span className="text-gray-900">Total</span>
                  <span className="text-teal-600">₹{total}</span>
                </div>
              </div>

              <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-600" />
                <span className="text-xs text-green-700">Your payment is secured with SSL encryption</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
