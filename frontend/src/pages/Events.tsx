import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Filter, Sparkles, X, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { eventApi, aiApi } from '../lib/api'
import type { Event } from '../types'
import toast from 'react-hot-toast'
import EventCard from '../components/Events/EventCard'

export default function Events() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [isAISearching, setIsAISearching] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [parsedFilters, setParsedFilters] = useState<any>(null)

  // Filter states
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [city, setCity] = useState('')
  const [priceMax, setPriceMax] = useState('')

  useEffect(() => {
    fetchEvents()
  }, [searchParams])

  const fetchEvents = async () => {
    setIsLoading(true)
    try {
      const params: Record<string, string> = {}
      
      if (searchParams.get('category')) params.category = searchParams.get('category')!
      if (searchParams.get('city')) params.city = searchParams.get('city')!
      if (searchParams.get('price_max')) params.price_max = searchParams.get('price_max')!
      if (searchParams.get('search')) params.search = searchParams.get('search')!

      const response = await eventApi.getAll(params)
      setEvents(response.data.events || [])
    } catch (error) {
      console.error('Failed to fetch events:', error)
      toast.error('Failed to load events')
      setEvents([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) {
      setSearchParams({})
      setParsedFilters(null)
      fetchEvents()
      return
    }

    setIsAISearching(true)
    try {
      const response = await aiApi.search(searchQuery)
      setEvents(response.data.events || [])
      setParsedFilters(response.data.ai_understanding)
      toast.success('AI found matching events!')
    } catch (error) {
      console.error('AI search failed:', error)
      // Fallback to regular search
      setSearchParams({ search: searchQuery })
      toast.error('AI search unavailable, using regular search')
    } finally {
      setIsAISearching(false)
    }
  }

  const applyFilters = () => {
    const params: Record<string, string> = {}
    if (category) params.category = category
    if (city) params.city = city
    if (priceMax) params.price_max = priceMax
    setSearchParams(params)
    setShowFilters(false)
  }

  const clearFilters = () => {
    setCategory('')
    setCity('')
    setPriceMax('')
    setSearchParams({})
    setParsedFilters(null)
    setSearchQuery('')
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-transparent py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-montserrat font-bold mb-2 text-gray-900 dark:text-white">
              Upcoming Events
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Discover what's happening near you
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2.5 border-2 border-teal-600 dark:border-teal-500 text-teal-600 dark:text-teal-400 font-medium rounded-lg hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </motion.div>

        {/* AI Search Bar */}
        <motion.form
          onSubmit={handleAISearch}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <div className="flex gap-3 max-w-2xl">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search events by name, category, or location...'
                className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500"
              />
            </div>
            <button
              type="submit"
              disabled={isAISearching}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-medium rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {isAISearching ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Search
                </>
              )}
            </button>
          </div>
        </motion.form>

        {/* AI Parsed Filters Display */}
        {parsedFilters && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-4 flex-wrap"
          >
            <span className="text-gray-600 dark:text-gray-400 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              AI understood:
            </span>
            {parsedFilters.city && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300">
                📍 {parsedFilters.city}
              </span>
            )}
            {parsedFilters.category && (
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                parsedFilters.category === 'tech' ? 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
              }`}>
                {parsedFilters.category}
              </span>
            )}
            {parsedFilters.price_max !== undefined && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                💰 Under ₹{parsedFilters.price_max}
              </span>
            )}
            {parsedFilters.date_from && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                📅 From {new Date(parsedFilters.date_from).toLocaleDateString()}
              </span>
            )}
            <button onClick={clearFilters} className="ml-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* Filters Panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                >
                  <option value="">All Categories</option>
                  <option value="tech">Tech</option>
                  <option value="social">Social</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Max Price (₹)</label>
                <input
                  type="number"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  placeholder="e.g. 1000"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 focus:border-teal-500 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-500/20 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                />
              </div>
              <div className="flex items-end gap-2">
                <button 
                  onClick={applyFilters} 
                  className="flex-1 px-6 py-3 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-medium rounded-lg transition-colors"
                >
                  Apply
                </button>
                <button 
                  onClick={clearFilters} 
                  className="px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Events Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-700 mb-4 rounded-xl" />
                <div className="h-6 bg-gray-200 dark:bg-gray-700 mb-2 rounded w-3/4" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 mb-4 rounded w-1/2" />
                <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 bg-teal-50 dark:bg-teal-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-8 h-8 text-teal-600 dark:text-teal-400" />
            </div>
            <h3 className="text-xl font-montserrat font-semibold mb-2 text-gray-900 dark:text-white">No events found</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Be the first to create an event or try different search terms</p>
            <div className="flex items-center justify-center gap-4">
              <Link 
                to="/create-event"
                className="px-6 py-2.5 bg-teal-600 dark:bg-teal-500 text-white font-medium rounded-lg hover:bg-teal-700 dark:hover:bg-teal-600 transition-colors inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Event
              </Link>
              <button 
                onClick={clearFilters} 
                className="px-6 py-2.5 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {events.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}

