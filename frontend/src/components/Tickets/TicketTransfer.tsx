import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiGift, HiMail, HiUser, HiX, HiCheck, HiClock, HiExclamation } from 'react-icons/hi';
import toast from 'react-hot-toast';

interface TicketTransferProps {
  bookingId: string;
  eventTitle: string;
  onTransferComplete?: () => void;
}

const TicketTransfer: React.FC<TicketTransferProps> = ({ bookingId, eventTitle, onTransferComplete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [message, setMessage] = useState('');
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!recipientEmail) {
      toast.error('Please enter recipient email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setStep('confirm');
  };

  const confirmTransfer = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/transfers/request/${bookingId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          recipientEmail,
          recipientName: recipientName || undefined,
          message: message || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to transfer ticket');
      }

      setStep('success');
      toast.success('Transfer request sent!');
      onTransferComplete?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to transfer ticket');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setRecipientEmail('');
    setRecipientName('');
    setMessage('');
    setStep('form');
    setIsOpen(false);
  };

  return (
    <>
      <motion.button
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-500/50 text-amber-400 hover:bg-amber-500/10 transition-colors"
      >
        <HiGift className="w-5 h-5" />
        <span>Transfer Ticket</span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && resetForm()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xl"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                      <HiGift className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">Transfer Ticket</h3>
                      <p className="text-sm text-gray-500 truncate max-w-[200px]">{eventTitle}</p>
                    </div>
                  </div>
                  <button
                    onClick={resetForm}
                    className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <HiX className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <AnimatePresence mode="wait">
                  {step === 'form' && (
                    <motion.form
                      key="form"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      onSubmit={handleSubmit}
                      className="space-y-4"
                    >
                      <p className="text-gray-600 text-sm">
                        Transfer this ticket to someone else. They'll receive an email to accept the transfer.
                      </p>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Recipient's Email *
                        </label>
                        <div className="relative">
                          <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="email"
                            value={recipientEmail}
                            onChange={(e) => setRecipientEmail(e.target.value)}
                            placeholder="friend@email.com"
                            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 outline-none transition-all"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Recipient's Name (optional)
                        </label>
                        <div className="relative">
                          <HiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="text"
                            value={recipientName}
                            onChange={(e) => setRecipientName(e.target.value)}
                            placeholder="Enter their name"
                            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Personal Message (optional)
                        </label>
                        <textarea
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Add a note for the recipient..."
                          rows={3}
                          maxLength={200}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 outline-none transition-all resize-none"
                        />
                        <p className="text-xs text-gray-500 mt-1">{message.length}/200 characters</p>
                      </div>

                      <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                        <div className="flex items-start gap-3">
                          <HiClock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-800">Transfer expires in 48 hours</p>
                            <p className="text-xs text-gray-600 mt-1">
                              The recipient must accept before the link expires. You can cancel anytime.
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold hover:opacity-90 transition-opacity"
                      >
                        Continue
                      </button>
                    </motion.form>
                  )}

                  {step === 'confirm' && (
                    <motion.div
                      key="confirm"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="space-y-4"
                    >
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <HiExclamation className="w-6 h-6 text-amber-600 flex-shrink-0" />
                          <div>
                            <h4 className="font-medium text-amber-700">Confirm Transfer</h4>
                            <p className="text-sm text-gray-600 mt-1">
                              You're about to transfer your ticket to:
                            </p>
                            <p className="text-gray-800 font-medium mt-2">{recipientEmail}</p>
                            {recipientName && (
                              <p className="text-gray-500 text-sm">{recipientName}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className="text-gray-600 text-sm">
                        Once the recipient accepts, you will no longer have access to this ticket. 
                        This action cannot be undone after acceptance.
                      </p>

                      <div className="flex gap-3">
                        <button
                          onClick={() => setStep('form')}
                          className="flex-1 py-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
                        >
                          Go Back
                        </button>
                        <button
                          onClick={confirmTransfer}
                          disabled={isLoading}
                          className="flex-1 py-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {isLoading ? (
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                              className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                            />
                          ) : (
                            <>
                              <HiGift className="w-5 h-5" />
                              Send Transfer
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 'success' && (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-center py-6"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', delay: 0.2 }}
                        className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center"
                      >
                        <HiCheck className="w-8 h-8 text-emerald-600" />
                      </motion.div>
                      
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">Transfer Sent!</h3>
                      <p className="text-gray-600 mb-6">
                        We've sent an email to <span className="text-gray-800 font-medium">{recipientEmail}</span> with 
                        instructions to accept the ticket.
                      </p>

                      <div className="bg-gray-50 rounded-lg p-4 text-left border border-gray-200">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">What happens next?</h4>
                        <ul className="text-sm text-gray-600 space-y-2">
                          <li className="flex items-start gap-2">
                            <span className="text-teal-600">•</span>
                            The recipient will receive an email with a link to accept
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="text-teal-600">•</span>
                            They have 48 hours to accept the transfer
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="text-teal-600">•</span>
                            You can cancel the transfer anytime before acceptance
                          </li>
                        </ul>
                      </div>

                      <button
                        onClick={resetForm}
                        className="mt-6 px-6 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                      >
                        Close
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default TicketTransfer;

