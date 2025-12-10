import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Clock, Users, Bell, X } from 'lucide-react'
import { waitlistApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

interface WaitlistButtonProps {
  eventId: string
  isSoldOut: boolean
}

export default function WaitlistButton({ eventId, isSoldOut }: WaitlistButtonProps) {
  const { user } = useAuthStore()
  const [isOnWaitlist, setIsOnWaitlist] = useState(false)
  const [position, setPosition] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    if (user) {
      checkWaitlistStatus()
    }
  }, [user, eventId])

  const checkWaitlistStatus = async () => {
    try {
      const response = await waitlistApi.getStatus(eventId)
      setIsOnWaitlist(response.data.on_waitlist)
      setPosition(response.data.position || null)
    } catch (error) {
      console.error('Failed to check waitlist status:', error)
    }
  }

  const handleJoinWaitlist = async () => {
    if (!user) {
      toast.error('Please login to join the waitlist')
      return
    }

    setIsLoading(true)
    try {
      const response = await waitlistApi.join({ event_id: eventId })
      setIsOnWaitlist(true)
      setPosition(response.data.position)
      toast.success(`You're #${response.data.position} on the waitlist!`)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to join waitlist')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLeaveWaitlist = async () => {
    setIsLoading(true)
    try {
      await waitlistApi.leave(eventId)
      setIsOnWaitlist(false)
      setPosition(null)
      setShowConfirm(false)
      toast.success('You have left the waitlist')
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to leave waitlist')
    } finally {
      setIsLoading(false)
    }
  }

  if (!isSoldOut && !isOnWaitlist) {
    return null
  }

  return (
    <div className="mt-4">
      {isOnWaitlist ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-primary-500/10 border border-primary-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
              <Bell className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <p className="font-medium text-primary-400">You're on the Waitlist!</p>
              <p className="text-sm text-gray-500">
                Position: <span className="font-bold text-primary-300">#{position}</span>
              </p>
            </div>
          </div>
          
          <p className="text-sm text-gray-500 mb-3">
            We'll notify you when a spot opens up.
          </p>

          {showConfirm ? (
            <div className="flex gap-2">
              <button
                onClick={handleLeaveWaitlist}
                disabled={isLoading}
                className="flex-1 py-2 px-4 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors text-sm"
              >
                {isLoading ? 'Leaving...' : 'Confirm Leave'}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="py-2 px-4 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirm(true)}
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Leave Waitlist
            </button>
          )}
        </motion.div>
      ) : isSoldOut ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-gray-100 rounded-xl"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-secondary-500/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-secondary-400" />
            </div>
            <div>
              <p className="font-medium">Event is Sold Out</p>
              <p className="text-sm text-gray-500">Join the waitlist to get notified</p>
            </div>
          </div>

          <button
            onClick={handleJoinWaitlist}
            disabled={isLoading || !user}
            className="w-full py-3 px-4 bg-gradient-to-r from-primary-500 to-accent-500 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Joining...
              </>
            ) : (
              <>
                <Bell className="w-5 h-5" />
                Join Waitlist
              </>
            )}
          </button>

          {!user && (
            <p className="text-xs text-gray-400 text-center mt-2">
              Please login to join the waitlist
            </p>
          )}
        </motion.div>
      ) : null}
    </div>
  )
}

// Waitlist page component for user dashboard
export function MyWaitlists() {
  const [entries, setEntries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchWaitlists()
  }, [])

  const fetchWaitlists = async () => {
    try {
      const response = await waitlistApi.getMyWaitlists()
      setEntries(response.data.waitlist_entries || [])
    } catch (error) {
      console.error('Failed to fetch waitlists:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLeave = async (eventId: string) => {
    try {
      await waitlistApi.leave(eventId)
      toast.success('Left waitlist')
      fetchWaitlists()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to leave waitlist')
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="flex gap-4">
              <div className="w-20 h-20 bg-gray-200 rounded-lg" />
              <div className="flex-1">
                <div className="h-5 bg-gray-200 rounded w-1/2 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="card text-center py-8">
        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">You're not on any waitlists</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <motion.div
          key={entry.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <div className="flex gap-4">
            <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
              {entry.events?.banner_url ? (
                <img
                  src={entry.events.banner_url}
                  alt={entry.events?.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary-500/30 to-accent-500/30" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{entry.events?.title}</h3>
              <p className="text-sm text-gray-500">
                {entry.events?.date && new Date(entry.events.date).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  entry.status === 'notified'
                    ? 'bg-accent-500/20 text-accent-400'
                    : 'bg-primary-500/20 text-primary-400'
                }`}>
                  {entry.status === 'notified' ? '🔔 Spot Available!' : `#${entry.position} in line`}
                </span>
              </div>
            </div>

            <button
              onClick={() => handleLeave(entry.event_id)}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              title="Leave waitlist"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

