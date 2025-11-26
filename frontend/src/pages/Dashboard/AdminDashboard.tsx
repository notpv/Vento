import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  Calendar,
  Shield,
  Search,
  Ban,
  CheckCircle,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { User, Event } from '../../types'

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'events' | 'reports'>('users')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [usersRes, eventsRes] = await Promise.all([
        supabase.from('users').select('*').order('created_at', { ascending: false }),
        supabase.from('events').select('*, users(full_name, email)').order('created_at', { ascending: false }),
      ])

      if (usersRes.data) setUsers(usersRes.data)
      if (eventsRes.data) setEvents(eventsRes.data)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const stats = [
    {
      icon: Users,
      label: 'Total Users',
      value: users.length,
      change: '+12%',
      color: 'text-blue-400',
      bg: 'bg-blue-500/20',
    },
    {
      icon: Calendar,
      label: 'Total Events',
      value: events.length,
      change: '+8%',
      color: 'text-green-400',
      bg: 'bg-green-500/20',
    },
    {
      icon: Shield,
      label: 'Organizers',
      value: users.filter((u) => u.role === 'organizer').length,
      change: '+5%',
      color: 'text-purple-400',
      bg: 'bg-purple-500/20',
    },
    {
      icon: AlertTriangle,
      label: 'Pending Reports',
      value: 3,
      change: '-2',
      color: 'text-yellow-400',
      bg: 'bg-yellow-500/20',
    },
  ]

  const filteredUsers = users.filter((user) =>
    user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredEvents = events.filter((event) =>
    event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.city?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleBanUser = async (userId: string, isBanned: boolean) => {
    try {
      await supabase
        .from('users')
        .update({ is_banned: !isBanned })
        .eq('id', userId)

      setUsers(users.map((u) => (u.id === userId ? { ...u, is_banned: !isBanned } : u)))
    } catch (error) {
      console.error('Failed to update user:', error)
    }
  }

  const handleApproveEvent = async (eventId: string) => {
    try {
      await supabase
        .from('events')
        .update({ status: 'published' })
        .eq('id', eventId)

      setEvents(events.map((e) => (e.id === eventId ? { ...e, status: 'published' } : e)))
    } catch (error) {
      console.error('Failed to approve event:', error)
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
    <div className="min-h-screen py-8 px-4">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-montserrat font-bold">Admin Dashboard</h1>
            <p className="text-dark-400">Manage users, events, and platform settings</p>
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
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${stat.bg}`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stat.value}</p>
                      <p className="text-sm text-dark-400">{stat.label}</p>
                    </div>
                  </div>
                  <span className={`text-sm ${stat.change.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                    {stat.change}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Tabs & Search */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
            <div className="flex bg-dark-800 rounded-xl p-1">
              {(['users', 'events', 'reports'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                    activeTab === tab
                      ? 'bg-primary-500 text-white'
                      : 'text-dark-400 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="input-field pl-10 w-full sm:w-64"
              />
            </div>
          </div>

          {/* Users Table */}
          {activeTab === 'users' && (
            <div className="card overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">User</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden md:table-cell">Role</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden lg:table-cell">Joined</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-dark-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-dark-800 hover:bg-dark-800/50 transition-colors">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                            <span className="text-primary-400 font-medium">
                              {user.full_name?.charAt(0) || 'U'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{user.full_name || 'Unknown'}</p>
                            <p className="text-sm text-dark-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                          user.role === 'admin'
                            ? 'bg-red-500/20 text-red-400'
                            : user.role === 'organizer'
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-dark-600 text-dark-300'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-dark-400 hidden lg:table-cell">
                        {new Date(user.created_at || '').toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-4 px-4">
                        {user.is_banned ? (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                            Banned
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleBanUser(user.id, user.is_banned || false)}
                            className={`p-2 rounded-lg transition-colors ${
                              user.is_banned
                                ? 'text-green-400 hover:bg-green-500/10'
                                : 'text-red-400 hover:bg-red-500/10'
                            }`}
                            title={user.is_banned ? 'Unban user' : 'Ban user'}
                          >
                            {user.is_banned ? <CheckCircle className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Events Table */}
          {activeTab === 'events' && (
            <div className="card overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Event</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden md:table-cell">Organizer</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400 hidden lg:table-cell">Date</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-dark-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => (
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
                      <td className="py-4 px-4 text-dark-400 hidden md:table-cell">
                        {(event as any).users?.full_name || 'Unknown'}
                      </td>
                      <td className="py-4 px-4 text-dark-400 hidden lg:table-cell">
                        {new Date(event.date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                          event.status === 'published'
                            ? 'bg-green-500/20 text-green-400'
                            : event.status === 'cancelled'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {event.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex justify-end gap-2">
                          {event.status === 'draft' && (
                            <button
                              onClick={() => handleApproveEvent(event.id)}
                              className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                              title="Approve event"
                            >
                              <CheckCircle className="w-5 h-5" />
                            </button>
                          )}
                          <button
                            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Delete event"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div className="card text-center py-16">
              <AlertTriangle className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Reports Management</h3>
              <p className="text-dark-400">
                No pending reports to review at this time.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
