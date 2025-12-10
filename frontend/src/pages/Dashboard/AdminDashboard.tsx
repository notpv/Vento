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
      color: 'text-blue-600',
      bg: 'bg-blue-100',
    },
    {
      icon: Calendar,
      label: 'Total Events',
      value: events.length,
      change: '+8%',
      color: 'text-green-600',
      bg: 'bg-green-100',
    },
    {
      icon: Shield,
      label: 'Organizers',
      value: users.filter((u) => u.role === 'organizer').length,
      change: '+5%',
      color: 'text-purple-600',
      bg: 'bg-purple-100',
    },
    {
      icon: AlertTriangle,
      label: 'Pending Reports',
      value: 3,
      change: '-2',
      color: 'text-amber-600',
      bg: 'bg-amber-100',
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-100 rounded-2xl mb-4">
              <Shield className="w-8 h-8 text-teal-600" />
            </div>
            <h1 className="text-3xl font-montserrat font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-500 mt-2">Manage users, events, and platform settings</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-4 rounded-2xl ${stat.bg}`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                      <p className="text-sm text-gray-500">{stat.label}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-medium px-2 py-1 rounded-lg ${stat.change.startsWith('+') ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {stat.change}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Tabs & Search */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
            <div className="flex bg-white border border-gray-200 rounded-2xl p-1.5 shadow-sm">
              {(['users', 'events', 'reports'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-2.5 rounded-xl font-medium transition-all capitalize ${
                    activeTab === tab
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="pl-12 w-full sm:w-72 bg-white border border-gray-200 rounded-2xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent shadow-sm"
              />
            </div>
          </div>

          {/* Users Table */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">User</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600 hidden md:table-cell">Role</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600 hidden lg:table-cell">Joined</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Status</th>
                    <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shadow-sm">
                            <span className="text-white font-semibold text-lg">
                              {user.full_name?.charAt(0) || 'U'}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{user.full_name || 'Unknown'}</p>
                            <p className="text-sm text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 hidden md:table-cell">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                          user.role === 'admin'
                            ? 'bg-red-100 text-red-700'
                            : user.role === 'organizer'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-gray-500 hidden lg:table-cell">
                        {new Date(user.created_at || '').toLocaleDateString('en-IN', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </td>
                      <td className="py-4 px-6">
                        {user.is_banned ? (
                          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 text-red-700">
                            Banned
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-100 text-green-700">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleBanUser(user.id, user.is_banned || false)}
                            className={`p-2.5 rounded-xl transition-colors ${
                              user.is_banned
                                ? 'text-green-600 bg-green-50 hover:bg-green-100'
                                : 'text-red-600 bg-red-50 hover:bg-red-100'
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
              {filteredUsers.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No users found</p>
                </div>
              )}
            </div>
          )}

          {/* Events Table */}
          {activeTab === 'events' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Event</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600 hidden md:table-cell">Organizer</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600 hidden lg:table-cell">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Status</th>
                    <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <img
                            src={event.banner_url || '/placeholder-event.jpg'}
                            alt={event.title}
                            className="w-14 h-14 rounded-xl object-cover shadow-sm"
                          />
                          <div>
                            <p className="font-semibold text-gray-900 line-clamp-1">{event.title}</p>
                            <p className="text-sm text-gray-500">{event.city}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-gray-600 hidden md:table-cell font-medium">
                        {(event as any).users?.full_name || 'Unknown'}
                      </td>
                      <td className="py-4 px-6 text-gray-500 hidden lg:table-cell">
                        {new Date(event.date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                          event.status === 'published'
                            ? 'bg-green-100 text-green-700'
                            : event.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {event.status}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex justify-end gap-2">
                          {event.status === 'draft' && (
                            <button
                              onClick={() => handleApproveEvent(event.id)}
                              className="p-2.5 text-green-600 bg-green-50 hover:bg-green-100 rounded-xl transition-colors"
                              title="Approve event"
                            >
                              <CheckCircle className="w-5 h-5" />
                            </button>
                          )}
                          <button
                            className="p-2.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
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
              {filteredEvents.length === 0 && (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No events found</p>
                </div>
              )}
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm text-center py-16">
              <div className="w-20 h-20 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-10 h-10 text-amber-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Reports Management</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                No pending reports to review at this time. All reports will appear here for moderation.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

