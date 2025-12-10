import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Filter, X, MapPin, Calendar, Tag, IndianRupee, SlidersHorizontal, Sparkles } from 'lucide-react'

interface FilterState {
  search: string
  category: string
  city: string
  priceMin: string
  priceMax: string
  dateFrom: string
  dateTo: string
  locationType: string
  sortBy: string
}

interface SearchFiltersProps {
  onFilterChange: (filters: FilterState) => void
  onAISearch?: (query: string) => void
  isLoading?: boolean
}

const INDIAN_CITIES = [
  'All Cities',
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Chandigarh',
  'Kochi',
  'Goa',
  'Indore',
  'Bhopal'
]

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'tech', label: '💻 Tech & IT' },
  { value: 'social', label: '🎉 Social & Entertainment' }
]

const LOCATION_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'physical', label: '📍 In-Person' },
  { value: 'virtual', label: '💻 Virtual' },
  { value: 'hybrid', label: '🔄 Hybrid' }
]

const SORT_OPTIONS = [
  { value: 'date_asc', label: 'Date (Earliest First)' },
  { value: 'date_desc', label: 'Date (Latest First)' },
  { value: 'price_asc', label: 'Price (Low to High)' },
  { value: 'price_desc', label: 'Price (High to Low)' },
  { value: 'popularity', label: 'Most Popular' }
]

const QUICK_FILTERS = [
  { label: 'Free Events', filter: { priceMax: '0' } },
  { label: 'This Weekend', filter: { dateRange: 'weekend' } },
  { label: 'Virtual', filter: { locationType: 'virtual' } },
  { label: 'Tech Events', filter: { category: 'tech' } }
]

export default function SearchFilters({ onFilterChange, onAISearch, isLoading }: SearchFiltersProps) {
  const [showFilters, setShowFilters] = useState(false)
  const [aiSearchMode, setAiSearchMode] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    category: '',
    city: '',
    priceMin: '',
    priceMax: '',
    dateFrom: '',
    dateTo: '',
    locationType: '',
    sortBy: 'date_asc'
  })

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value && key !== 'sortBy' && key !== 'search'
  ).length

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (!aiSearchMode) {
        onFilterChange(filters)
      }
    }, 300)
    return () => clearTimeout(debounce)
  }, [filters, aiSearchMode, onFilterChange])

  const handleInputChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleAISearch = () => {
    if (filters.search && onAISearch) {
      onAISearch(filters.search)
    }
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      city: '',
      priceMin: '',
      priceMax: '',
      dateFrom: '',
      dateTo: '',
      locationType: '',
      sortBy: 'date_asc'
    })
  }

  const applyQuickFilter = (quickFilter: { priceMax?: string; dateRange?: string; locationType?: string; category?: string }) => {
    if (quickFilter.priceMax !== undefined) {
      handleInputChange('priceMax', quickFilter.priceMax)
    }
    if (quickFilter.locationType) {
      handleInputChange('locationType', quickFilter.locationType)
    }
    if (quickFilter.category) {
      handleInputChange('category', quickFilter.category)
    }
    if (quickFilter.dateRange === 'weekend') {
      const today = new Date()
      const dayOfWeek = today.getDay()
      const daysUntilSaturday = (6 - dayOfWeek + 7) % 7 || 7
      const saturday = new Date(today)
      saturday.setDate(today.getDate() + daysUntilSaturday)
      const sunday = new Date(saturday)
      sunday.setDate(saturday.getDate() + 1)
      handleInputChange('dateFrom', saturday.toISOString().split('T')[0])
      handleInputChange('dateTo', sunday.toISOString().split('T')[0])
    }
  }

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            {aiSearchMode ? (
              <Sparkles className="w-5 h-5 text-teal-500" />
            ) : (
              <Search className="w-5 h-5" />
            )}
          </div>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => handleInputChange('search', e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && aiSearchMode) {
                handleAISearch()
              }
            }}
            placeholder={aiSearchMode 
              ? "Try: 'tech meetups in Bangalore this weekend under ₹500'" 
              : "Search events..."
            }
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25 transition-all"
          />
          {filters.search && (
            <button
              onClick={() => handleInputChange('search', '')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* AI Search Toggle */}
        <button
          onClick={() => setAiSearchMode(!aiSearchMode)}
          className={`px-4 rounded-xl border transition-all flex items-center gap-2 ${
            aiSearchMode
              ? 'bg-teal-50 border-teal-500 text-teal-600'
              : 'bg-white border-gray-300 text-gray-600 hover:text-gray-800'
          }`}
          title="AI-powered natural language search"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">AI Search</span>
        </button>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 rounded-xl border transition-all flex items-center gap-2 ${
            showFilters || activeFilterCount > 0
              ? 'bg-teal-50 border-teal-500 text-teal-600'
              : 'bg-white border-gray-300 text-gray-600 hover:text-gray-800'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span className="hidden sm:inline">Filters</span>
          {activeFilterCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-teal-500 text-white text-xs flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2">
        {QUICK_FILTERS.map((qf) => (
          <button
            key={qf.label}
            onClick={() => applyQuickFilter(qf.filter)}
            className="px-3 py-1.5 text-sm rounded-full bg-white border border-gray-200 text-gray-600 hover:text-gray-800 hover:border-gray-300 transition-colors"
          >
            {qf.label}
          </button>
        ))}
      </div>

      {/* AI Search Hint */}
      <AnimatePresence>
        {aiSearchMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg">
              <p className="text-teal-700 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>
                  AI Search understands natural language! Try describing what you're looking for.
                </span>
              </p>
              <button
                onClick={handleAISearch}
                disabled={!filters.search || isLoading}
                className="mt-2 btn-primary text-sm px-4 py-1.5 disabled:opacity-50"
              >
                {isLoading ? 'Searching...' : 'Search with AI'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <Tag className="w-4 h-4" />
                    Category
                  </label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                {/* City */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    City
                  </label>
                  <select
                    value={filters.city}
                    onChange={(e) => handleInputChange('city', e.target.value === 'All Cities' ? '' : e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  >
                    {INDIAN_CITIES.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                {/* Location Type */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <Filter className="w-4 h-4" />
                    Event Type
                  </label>
                  <select
                    value={filters.locationType}
                    onChange={(e) => handleInputChange('locationType', e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  >
                    {LOCATION_TYPES.map((lt) => (
                      <option key={lt.value} value={lt.value}>{lt.label}</option>
                    ))}
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5">Sort By</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleInputChange('sortBy', e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Price Range */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4" />
                    Min Price
                  </label>
                  <input
                    type="number"
                    value={filters.priceMin}
                    onChange={(e) => handleInputChange('priceMin', e.target.value)}
                    placeholder="₹0"
                    min="0"
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>

                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4" />
                    Max Price
                  </label>
                  <input
                    type="number"
                    value={filters.priceMax}
                    onChange={(e) => handleInputChange('priceMax', e.target.value)}
                    placeholder="Any"
                    min="0"
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>

                {/* Date Range */}
                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    From Date
                  </label>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => handleInputChange('dateFrom', e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>

                <div>
                  <label className="block text-gray-500 text-sm mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    To Date
                  </label>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => handleInputChange('dateTo', e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>
              </div>

              {/* Clear Filters Button */}
              {activeFilterCount > 0 && (
                <div className="flex justify-end">
                  <button
                    onClick={clearFilters}
                    className="text-sm text-teal-400 hover:text-teal-300 flex items-center gap-1"
                  >
                    <X className="w-4 h-4" />
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

