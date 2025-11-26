import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Shield, Loader2, CheckCircle } from 'lucide-react';
import api from '../../lib/api';

// Declare Razorpay types
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  close: () => void;
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutProps {
  bookingId: string;
  eventId: string;
  ticketId: string;
  eventTitle: string;
  amount: number;
  ticketCount: number;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  onSuccess: (paymentId: string) => void;
  onError: (error: string) => void;
}

const RazorpayCheckout: React.FC<RazorpayCheckoutProps> = ({
  eventId,
  ticketId,
  eventTitle,
  amount,
  ticketCount,
  userEmail,
  userName,
  userPhone,
  onSuccess,
  onError,
}) => {
  const [loading, setLoading] = useState(false);
  const [mockPaymentStep, setMockPaymentStep] = useState<'idle' | 'processing' | 'success'>('idle');

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Mock payment flow for development
  const handleMockPayment = async (bookingId: string, orderId: string) => {
    setMockPaymentStep('processing');
    
    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    try {
      const verifyResult = await api.post('/razorpay/verify-payment', {
        razorpay_order_id: orderId,
        razorpay_payment_id: `mock_pay_${Date.now()}`,
        razorpay_signature: 'mock_signature',
        booking_id: bookingId,
        mock_mode: true,
      });

      if (verifyResult.data.status === 'success') {
        setMockPaymentStep('success');
        await new Promise(resolve => setTimeout(resolve, 1000));
        onSuccess(`mock_payment_${Date.now()}`);
      } else {
        onError('Mock payment verification failed');
      }
    } catch {
      onError('Mock payment failed');
    }
    
    setLoading(false);
  };

  const handlePayment = async () => {
    setLoading(true);

    try {
      // Create order on backend
      const { data } = await api.post('/razorpay/create-order', {
        event_id: eventId,
        ticket_id: ticketId,
        quantity: ticketCount,
      });

      if (!data.order_id) {
        onError('Failed to create payment order. Please try again.');
        setLoading(false);
        return;
      }

      const { order_id, booking_id, key_id, mock_mode } = data;

      // MOCK MODE: Show simulated payment flow
      if (mock_mode) {
        await handleMockPayment(booking_id, order_id);
        return;
      }

      // REAL MODE: Load Razorpay script and open checkout
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        onError('Failed to load Razorpay. Please check your internet connection.');
        setLoading(false);
        return;
      }

      // Initialize Razorpay checkout
      const options: RazorpayOptions = {
        key: key_id,
        amount: Math.round(amount * 100),
        currency: 'INR',
        name: 'VENTO',
        description: `${ticketCount} ticket(s) for ${eventTitle}`,
        order_id: order_id,
        handler: async (response: RazorpayResponse) => {
          try {
            // Verify payment on backend
            const verifyResult = await api.post('/razorpay/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              booking_id: booking_id,
            });

            if (verifyResult.data.status === 'success') {
              onSuccess(response.razorpay_payment_id);
            } else {
              onError('Payment verification failed. Please contact support.');
            }
          } catch {
            onError('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: userName,
          email: userEmail,
          contact: userPhone,
        },
        theme: {
          color: '#8B5CF6', // Purple theme to match VENTO
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
      setLoading(false);
    } catch (error) {
      console.error('Payment error:', error);
      onError('An error occurred while processing payment. Please try again.');
      setLoading(false);
    }
  };

  // Mock payment UI
  if (mockPaymentStep !== 'idle') {
    return (
      <div className="space-y-4">
        <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700 text-center">
          {mockPaymentStep === 'processing' && (
            <>
              <Loader2 className="w-12 h-12 text-purple-500 animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Processing Payment...</h3>
              <p className="text-gray-400 text-sm">This is a simulated payment (Mock Mode)</p>
            </>
          )}
          {mockPaymentStep === 'success' && (
            <>
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Payment Successful!</h3>
              <p className="text-gray-400 text-sm">Redirecting to your tickets...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Payment Summary */}
      <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-3">Payment Summary</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-gray-400">
            <span>Event</span>
            <span className="text-white">{eventTitle}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Tickets</span>
            <span className="text-white">{ticketCount}</span>
          </div>
          <div className="border-t border-gray-700 my-2"></div>
          <div className="flex justify-between text-lg font-semibold">
            <span className="text-white">Total</span>
            <span className="text-purple-400">₹{amount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Pay Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handlePayment}
        disabled={loading}
        className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl font-semibold text-white flex items-center justify-center gap-3 hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5" />
            Pay ₹{amount.toFixed(2)}
          </>
        )}
      </motion.button>

      {/* Security Badge */}
      <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
        <Shield className="w-4 h-4" />
        <span>Secured by Razorpay</span>
      </div>

      {/* Development Mode Notice */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-center">
        <p className="text-amber-500 text-sm">
          <strong>🧪 Development Mode:</strong> Payments are simulated. No real charges will be made.
        </p>
      </div>
    </div>
  );
};

export default RazorpayCheckout;
