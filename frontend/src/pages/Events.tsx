import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Filter, Sparkles, X } from 'lucide-react'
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
      // Use mock data for demo
      setEvents([
        {
          id: '1',
          organizer_id: 'demo',
          title: 'AI & Machine Learning Workshop',
          description: 'Learn the fundamentals of AI and ML with hands-on projects.',
          date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          location_type: 'physical',
          location_data: { city: 'Bangalore', venue_name: 'Tech Hub' },
          price: 499,
          capacity: 100,
          category: 'tech',
          status: 'published',
          banner_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800',
        },
        {
          id: '2',
          organizer_id: 'demo',
          title: 'Sunset Music Festival',
          description: 'An evening of live music, food, and fun.',
          date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          location_type: 'physical',
          location_data: { city: 'Mumbai', venue_name: 'Beach Arena' },
          price: 1999,
          capacity: 500,
          category: 'social',
          status: 'published',
          banner_url: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
        },
        {
          id: '3',
          organizer_id: 'demo',
          title: 'Startup Pitch Night',
          description: 'Watch innovative startups pitch their ideas to investors.',
          date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
          location_type: 'hybrid',
          location_data: { city: 'Delhi', venue_name: 'Startup Campus' },
          price: 0,
          capacity: 200,
          category: 'tech',
          status: 'published',
          banner_url: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800',
        },
      ])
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
      setParsedFilters(response.data.parsed_filters)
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
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-montserrat font-bold mb-2">
            Explore Events
          </h1>
          <p className="text-dark-400">
            Discover amazing events happening around you
          </p>
        </motion.div>

        {/* AI Search Bar */}
        <motion.form
          onSubmit={handleAISearch}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Try "Free tech events in Mumbai this month"'
                className="input-field pl-12"
              />
            </div>
            <button
              type="submit"
              disabled={isAISearching}
              className="btn-primary flex items-center gap-2 whitespace-nowrap"
            >
              {isAISearching ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  AI Search
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
            </button>
          </div>
        </motion.form>

        {/* AI Parsed Filters Display */}
        {parsedFilters && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 glass rounded-xl flex items-center gap-4 flex-wrap"
          >
            <span className="text-dark-400 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-400" />
              AI understood:
            </span>
            {parsedFilters.city && (
              <span className="tag">📍 {parsedFilters.city}</span>
            )}
            {parsedFilters.category && (
              <span className={`tag ${parsedFilters.category === 'tech' ? 'tag-tech' : 'tag-social'}`}>
                {parsedFilters.category}
              </span>
            )}
            {parsedFilters.price_max !== undefined && (
              <span className="tag">💰 Under ₹{parsedFilters.price_max}</span>
            )}
            {parsedFilters.date_from && (
              <span className="tag">📅 From {new Date(parsedFilters.date_from).toLocaleDateString()}</span>
            )}
            <button onClick={clearFilters} className="ml-auto text-dark-400 hover:text-dark-200">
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
            className="mb-6 p-6 glass rounded-xl"
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="input-label">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  <option value="">All Categories</option>
                  <option value="tech">Tech</option>
                  <option value="social">Social</option>
                </select>
              </div>
              <div>
                <label className="input-label">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="input-field"
                />
              </div>
              <div>
                <label className="input-label">Max Price (₹)</label>
                <input
                  type="number"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  placeholder="e.g. 1000"
                  className="input-field"
                />
              </div>
              <div className="flex items-end gap-2">
                <button onClick={applyFilters} className="btn-primary flex-1">
                  Apply
                </button>
                <button onClick={clearFilters} className="btn-secondary">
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
              <div key={i} className="card animate-pulse">
                <div className="h-48 skeleton mb-4 rounded-xl" />
                <div className="h-6 skeleton mb-2 w-3/4" />
                <div className="h-4 skeleton mb-4 w-1/2" />
                <div className="h-10 skeleton" />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-montserrat font-semibold mb-2">No events found</h3>
            <p className="text-dark-400 mb-6">Try adjusting your search or filters</p>
            <button onClick={clearFilters} className="btn-secondary">
              Clear Filters
            </button>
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
