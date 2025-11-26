import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Calendar, MapPin, Users } from 'lucide-react'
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Link to={`/events/${event.id}`} className="block group">
        <div className="card-hover overflow-hidden">
          {/* Banner */}
          <div className="relative h-48 -mx-6 -mt-6 mb-4 overflow-hidden">
            {event.banner_url ? (
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${event.category === 'tech' ? 'from-primary-500/30 to-blue-500/30' : 'from-accent-500/30 to-pink-500/30'}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-900/80 to-transparent" />
            
            {/* Category badge */}
            <span className={`absolute top-4 left-4 tag ${event.category === 'tech' ? 'tag-tech' : 'tag-social'}`}>
              {event.category}
            </span>
            
            {/* Price badge */}
            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-dark-900/80 backdrop-blur-sm text-sm font-semibold">
              {event.price === 0 ? 'Free' : `₹${event.price}`}
            </span>
          </div>

          {/* Content */}
          <h3 className="font-montserrat font-bold text-lg mb-2 line-clamp-2 group-hover:text-primary-400 transition-colors">
            {event.title}
          </h3>

          <div className="space-y-2 text-sm text-dark-400">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(event.date)}</span>
            </div>
            
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span className="truncate">
                {event.location_data?.city || event.location_data?.venue_name || 
                 (event.location_type === 'virtual' ? 'Online Event' : 'Location TBA')}
              </span>
            </div>

            {event.capacity && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>{event.spots_left ?? event.capacity} spots left</span>
              </div>
            )}
          </div>

          {/* Tags */}
          {event.tags && event.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {event.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="text-xs text-dark-500">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* CTA */}
          <div className="mt-4 pt-4 border-t border-dark-700/50">
            <span className="text-primary-400 font-medium text-sm group-hover:text-primary-300 transition-colors">
              View Details →
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
