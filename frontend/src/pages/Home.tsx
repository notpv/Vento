import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Sparkles, Calendar, Users, Zap, ArrowRight, Code, Music, Plus, CalendarDays, TrendingUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { eventApi } from '../lib/api'
import type { Event } from '../types'
import EventCard from '../components/Events/EventCard'
import { useAuthStore } from '../store/authStore'

export default function Home() {
  const { user, profile } = useAuthStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [trendingEvents, setTrendingEvents] = useState<Event[]>([])
  const [isLoadingEvents, setIsLoadingEvents] = useState(true)

  const isOrganizer = profile?.role === 'organizer' || profile?.role === 'admin'
  const createEventLink = user 
    ? (isOrganizer ? '/create-event' : '/register?upgrade=organizer')
    : '/register'

  useEffect(() => {
    fetchTrendingEvents()
  }, [])

  const fetchTrendingEvents = async () => {
    setIsLoadingEvents(true)
    try {
      const response = await eventApi.getAll({ limit: '6' })
      setTrendingEvents(response.data.events || [])
    } catch (error) {
      console.error('Failed to fetch trending events:', error)
      setTrendingEvents([])
    } finally {
      setIsLoadingEvents(false)
    }
  }

  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setIsSearching(true)
    try {
      window.location.href = `/events?q=${encodeURIComponent(searchQuery)}`
    } catch {
      toast.error('Search failed. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }

  const features = [
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: 'Smart Search',
      description: 'Type naturally — "free tech meetups this weekend" just works!',
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: 'Quick Setup',
      description: 'Launch your event in minutes. We handle the boring stuff!',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Easy Ticketing',
      description: 'Sell tickets, track RSVPs & get paid — all in one spot!',
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'AI Assistant',
      description: 'Instant answers for attendees. Less DMs for you!',
    },
  ]

  const categories = [
    {
      name: 'Tech & Innovation',
      icon: <Code className="w-8 h-8" />,
      description: 'Hackathons, workshops & mind-blowing conferences!',
      link: '/events?category=tech',
    },
    {
      name: 'Social & Fun',
      icon: <Music className="w-8 h-8" />,
      description: 'Concerts, meetups & unforgettable parties!',
      link: '/events?category=social',
    },
  ]



  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0 }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-transparent">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-teal-600 to-teal-800 dark:from-teal-700 dark:to-teal-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl"
          >
            <h1 className="text-4xl md:text-6xl font-montserrat font-bold mb-6 text-white">
              Find Your Vibe & Live Your Moment!
            </h1>
            <p className="text-xl text-teal-50 mb-8" style={{ lineHeight: '1.75' }}>
              From epic concerts to game-changing conferences — discover experiences that create unforgettable memories. Start exploring now!
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/events"
                className="px-8 py-3.5 bg-white text-teal-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors inline-flex items-center justify-center gap-2 min-w-[160px]"
              >
                Explore Events
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={createEventLink}
                className="px-8 py-3.5 border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition-colors inline-flex items-center justify-center min-w-[160px]"
              >
                Create Event
              </Link>
            </div>
          </motion.div>
        </div>
      </section>



      {/* AI Search Section */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-8"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4 text-gray-900 dark:text-white">
              What's on Your Mind?
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Just type it like you'd tell a friend — our AI gets you!
            </p>
          </motion.div>

          <motion.form
            onSubmit={handleAISearch}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Try "coding workshops in Bangalore" or "free events this weekend"'
                  className="w-full pl-12 pr-4 py-4 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:border-teal-500 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-500/20 focus:outline-none text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-6 py-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {isSearching ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span className="hidden sm:inline">AI Search</span>
                  </>
                )}
              </button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-white dark:bg-gray-800/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4 text-gray-900 dark:text-white">
              What's Your Scene?
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300">Pick your passion — we've got something for everyone!</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Link
                  to={category.link}
                  className="block group h-full"
                >
                  <div className="relative overflow-hidden rounded-xl p-6 sm:p-8 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-teal-300 dark:hover:border-teal-600 hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-black/30 transition-all duration-300 h-full min-h-[120px] flex items-center">
                    <div className="flex items-center gap-4 sm:gap-6 w-full">
                      <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 dark:from-teal-500 dark:to-teal-700 text-white shadow-lg flex-shrink-0">
                        {category.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl sm:text-2xl font-montserrat font-bold mb-1 text-gray-900 dark:text-white">{category.name}</h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">{category.description}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-gray-400 dark:text-gray-500 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-2 transition-all" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4 text-gray-900 dark:text-white">
              Built to <span className="text-teal-600 dark:text-teal-400">Actually Help</span>
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Smart features that save you time — whether you're hunting for events or hosting them!
            </p>
          </motion.div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 sm:p-6 hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-black/20 transition-shadow flex flex-col min-h-[180px]"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4 flex-shrink-0">
                  {feature.icon}
                </div>
                <h3 className="text-base sm:text-lg font-montserrat font-semibold mb-2 text-gray-900 dark:text-white">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm flex-1">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="py-20 bg-white dark:bg-gray-800/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-2 flex items-center gap-3 text-gray-900 dark:text-white">
                <TrendingUp className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                Trending in India
              </h2>
              <p className="text-gray-600 dark:text-gray-400">Hot events people are talking about</p>
            </div>
            <Link to="/events" className="text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 font-medium flex items-center gap-2">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          {/* Trending events from database */}
          {isLoadingEvents ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden animate-pulse">
                  <div className="h-48 bg-gray-200 dark:bg-gray-700" />
                  <div className="p-6">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16 mb-3" />
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-3" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3 mb-4" />
                    <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : trendingEvents.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="w-16 h-16 bg-teal-50 dark:bg-teal-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="w-8 h-8 text-teal-600 dark:text-teal-400" />
              </div>
              <h3 className="text-xl font-montserrat font-semibold mb-2 text-gray-900 dark:text-white">No events yet</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Be the first to create an amazing event!</p>
              <Link
                to={createEventLink}
                className="px-6 py-2.5 bg-teal-600 dark:bg-teal-500 text-white font-medium rounded-lg hover:bg-teal-700 dark:hover:bg-teal-600 transition-colors inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Event
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {trendingEvents.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-2xl p-12 text-center bg-gradient-to-br from-teal-600 to-teal-800 text-white"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4">
              Ready to Host Something Epic?
            </h2>
            <p className="text-xl text-teal-100 mb-8 max-w-xl mx-auto">
              Join thousands of creators bringing people together. Your next big event starts here!
            </p>
            <Link 
              to="/register" 
              className="px-8 py-3 bg-white text-teal-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors inline-flex items-center gap-2"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

