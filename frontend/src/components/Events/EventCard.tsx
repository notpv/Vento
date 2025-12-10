import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Calendar, MapPin, Users, User } from 'lucide-react'
import type { Event } from '../../types'

interface EventCardProps {
  event: Event
  index?: number
}

export default function EventCard({ event, index = 0 }: EventCardProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  // Check if event is in the past
  const isPastEvent = new Date(event.date) < new Date()

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="h-full"
    >
      <Link to={`/events/${event.id}`} className="block group h-full">
        <motion.div
          className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-lg dark:hover:shadow-xl dark:hover:shadow-black/30 hover:border-teal-200 dark:hover:border-teal-700 transition-all duration-300 overflow-hidden cursor-pointer h-full flex flex-col ${isPastEvent ? 'opacity-75' : ''}`}
          whileHover={{ y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Banner - Fixed height */}
          <div className="relative h-48 flex-shrink-0 overflow-hidden">
            {event.banner_url ? (
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
              />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${event.category === 'tech' ? 'from-teal-500 to-teal-700' : 'from-emerald-500 to-emerald-700'}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
            
            {/* Past event overlay */}
            {isPastEvent && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="bg-gray-900/80 text-white px-4 py-2 rounded-full text-sm font-semibold">
                  Event Over
                </span>
              </div>
            )}
            
            {/* Featured badge */}
            {event.featured && !isPastEvent && (
              <div className="absolute top-4 right-4 bg-teal-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                Featured
              </div>
            )}
            
            {/* Price badge */}
            <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-sm font-semibold text-gray-900 dark:text-gray-100">
              {!event.price || event.price === 0 ? 'Free' : `₹${event.price}`}
            </span>
          </div>

          {/* Content - Flex grow to fill remaining space */}
          <div className="p-6 flex flex-col flex-1">
            {/* Category badge - Fixed height */}
            <div className="h-7 mb-3">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                event.category === 'tech' 
                  ? 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300' 
                  : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
              }`}>
                {event.category}
              </span>
            </div>

            {/* Title - Fixed height with line clamp */}
            <h3 className="font-montserrat font-semibold text-lg text-gray-900 dark:text-gray-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-2 h-14 mb-3">
              {event.title}
            </h3>

            {/* Event details - Fixed height */}
            <div className="flex flex-col gap-2 h-20 mb-4">
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Calendar className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm truncate">{formatDate(event.date)}</span>
              </div>
              
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm truncate">
                  {event.location_data?.city || event.location_data?.venue_name || 
                   (event.location_type === 'virtual' ? 'Online Event' : 'Location TBA')}
                </span>
              </div>

              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Users className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm">{event.spots_left ?? event.capacity ?? 0} spots left</span>
              </div>
            </div>

            {/* Tags - Fixed height */}
            <div className="flex flex-wrap gap-2 h-6 overflow-hidden mb-4">
              {event.tags && event.tags.length > 0 ? (
                event.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="text-xs text-gray-500 dark:text-gray-400">
                    #{tag}
                  </span>
                ))
              ) : (
                <span className="text-xs text-transparent select-none">placeholder</span>
              )}
            </div>

            {/* Spacer to push footer to bottom */}
            <div className="flex-1" />

            {/* Price footer - Fixed at bottom */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700 h-14">
              <div className="flex items-center gap-2">
                {event.users?.profile_data?.avatar_url ? (
                  <img 
                    src={event.users.profile_data.avatar_url} 
                    alt={event.users.profile_data?.name || 'Organizer'} 
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center">
                    <User className="w-3 h-3 text-white" />
                  </div>
                )}
                <span className="text-gray-500 dark:text-gray-400 text-xs truncate max-w-[80px]">
                  {event.users?.profile_data?.name || event.users?.email?.split('@')[0] || 'Organizer'}
                </span>
              </div>
              <span className="text-teal-600 dark:text-teal-400 font-montserrat text-lg font-semibold">
                {event.price === 0 ? 'Free' : `₹${event.price}`}
              </span>
            </div>
          </div>
        </motion.div>
      </Link>
    </motion.div>
  )
}

