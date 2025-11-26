import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Calendar,
  Users,
  Ticket,
  IndianRupee,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  TrendingUp,
  Clock,
} from 'lucide-react'
import { eventsApi } from '../../lib/api'
import type { Event } from '../../types'

export default function OrganizerDashboard() {
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)

  useEffect(() => {
    fetchMyEvents()
  }, [])

  const fetchMyEvents = async () => {
    try {
      const response = await eventsApi.getMyEvents()
      setEvents(response.data.events)
    } catch (error) {
      console.error('Failed to fetch events:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const stats = [
    {
      icon: Calendar,
      label: 'Total Events',
      value: events.length,
      color: 'text-blue-400',
      bg: 'bg-blue-500/20',
    },
    {
      icon: Users,
      label: 'Total Attendees',
      value: events.reduce((acc, e) => acc + (e.bookings_count || 0), 0),
      color: 'text-green-400',
      bg: 'bg-green-500/20',
    },
    {
      icon: Ticket,
      label: 'Tickets Sold',
      value: events.reduce((acc, e) => acc + (e.tickets_sold || 0), 0),
      color: 'text-purple-400',
      bg: 'bg-purple-500/20',
    },
    {
      icon: IndianRupee,
      label: 'Total Revenue',
      value: `₹${events.reduce((acc, e) => acc + (e.revenue || 0), 0).toLocaleString()}`,
      color: 'text-yellow-400',
      bg: 'bg-yellow-500/20',
    },
  ]

  const getStatusBadge = (event: Event) => {
    const eventDate = new Date(event.date)
    const now = new Date()

    if (event.status === 'cancelled') {
      return { text: 'Cancelled', color: 'bg-red-500/20 text-red-400' }
    }
    if (eventDate < now) {
      return { text: 'Completed', color: 'bg-dark-600 text-dark-400' }
    }
    if (event.status === 'published') {
      return { text: 'Live', color: 'bg-green-500/20 text-green-400' }
    }
    return { text: 'Draft', color: 'bg-yellow-500/20 text-yellow-400' }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-montserrat font-bold">Organizer Dashboard</h1>
              <p className="text-dark-400">Manage your events and track performance</p>
            </div>
            <Link to="/create-event" className="btn-primary flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create Event
            </Link>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${stat.bg}`}>
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-sm text-dark-400">{stat.label}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Events Table */}
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">My Events</h2>
              <div className="flex items-center gap-2 text-sm text-dark-400">
                <TrendingUp className="w-4 h-4" />
                <span>{events.filter((e) => new Date(e.date) > new Date()).length} upcoming</span>
              </div>
            </div>

            {events.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-dark-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No events yet</h3>
                <p className="text-dark-400 mb-6">Create your first event to get started</p>
                <Link to="/create-event" className="btn-primary inline-flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Create Event
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-700">
                      <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Event</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden md:table-cell">Date</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden lg:table-cell">Attendees</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Status</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-dark-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((event) => {
                      const status = getStatusBadge(event)
                      return (
                        <tr key={event.id} className="border-b border-dark-800 hover:bg-dark-800/50 transition-colors">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={event.banner_url || '/placeholder-event.jpg'}
                                alt={event.title}
                                className="w-12 h-12 rounded-lg object-cover"
                              />
                              <div>
                                <p className="font-medium line-clamp-1">{event.title}</p>
                                <p className="text-sm text-dark-400">{event.city}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 hidden md:table-cell">
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="w-4 h-4 text-dark-400" />
                              {new Date(event.date).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                          </td>
                          <td className="py-4 px-4 hidden lg:table-cell">
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-dark-400" />
                              <span>{event.bookings_count || 0} / {event.capacity}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                              {status.text}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <div className="relative flex justify-end">
                              <button
                                onClick={() => setActiveMenu(activeMenu === event.id ? null : event.id)}
                                className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                              >
                                <MoreVertical className="w-5 h-5" />
                              </button>

                              {activeMenu === event.id && (
                                <div className="absolute right-0 top-full mt-1 w-40 bg-dark-800 rounded-xl border border-dark-700 shadow-xl z-10">
                                  <Link
                                    to={`/events/${event.id}`}
                                    className="flex items-center gap-2 px-4 py-2 hover:bg-dark-700 transition-colors"
                                  >
                                    <Eye className="w-4 h-4" />
                                    View
                                  </Link>
                                  <Link
                                    to={`/edit-event/${event.id}`}
                                    className="flex items-center gap-2 px-4 py-2 hover:bg-dark-700 transition-colors"
                                  >
                                    <Edit className="w-4 h-4" />
                                    Edit
                                  </Link>
                                  <button
                                    className="flex items-center gap-2 px-4 py-2 w-full text-red-400 hover:bg-red-500/10 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
