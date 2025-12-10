import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Save,
  Loader2,
  Calendar,
  Clock,
  MapPin,
  Users,
  Image,
  FileText,
  Tag,
  Globe,
  CheckCircle,
  XCircle,
  AlertCircle,
  Ticket,
  Plus,
  Trash2,
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { eventsApi } from '../lib/api'

// Display categories for UI
const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Webinar',
  'Concert',
  'Festival',
  'Sports',
  'Exhibition',
  'Networking',
  'Cultural',
  'Comedy',
]

// Map display categories to database enum values
const CATEGORY_TO_DB_MAP: Record<string, 'tech' | 'social'> = {
  'Conference': 'tech',
  'Workshop': 'tech',
  'Hackathon': 'tech',
  'Meetup': 'tech',
  'Webinar': 'tech',
  'Concert': 'social',
  'Festival': 'social',
  'Sports': 'social',
  'Exhibition': 'social',
  'Networking': 'social',
  'Cultural': 'social',
  'Comedy': 'social',
}

// Reverse map for display
const DB_TO_CATEGORY_MAP: Record<string, string> = {
  'tech': 'Conference',
  'social': 'Concert',
}

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', icon: FileText, color: 'text-yellow-600 bg-yellow-100' },
  { value: 'published', label: 'Published (Live)', icon: Globe, color: 'text-green-600 bg-green-100' },
  { value: 'cancelled', label: 'Cancelled', icon: XCircle, color: 'text-red-600 bg-red-100' },
]

interface TicketForm {
  id?: string
  name: string
  description: string
  price: number
  quantity: number
}

export default function EditEvent() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [originalEvent, setOriginalEvent] = useState<any>(null)
  const [tickets, setTickets] = useState<TicketForm[]>([])
  const [bannerFit, setBannerFit] = useState<'cover' | 'contain' | 'fill'>('cover')

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    displayCategory: '',
    status: 'draft',
    date: '',
    time: '',
    venue: '',
    city: '',
    capacity: 100,
    price: 0,
    banner_url: '',
  })

  useEffect(() => {
    if (id) {
      fetchEvent()
    }
  }, [id])

  const fetchEvent = async () => {
    try {
      const response = await eventsApi.getById(id!)
      const event = response.data.event
      setOriginalEvent(event)

      // Parse date and time from ISO string
      const eventDate = new Date(event.date)
      const dateStr = eventDate.toISOString().split('T')[0]
      const timeStr = eventDate.toTimeString().slice(0, 5)

      // Get display category from meta_data or derive from DB category
      const displayCategory = event.meta_data?.display_category || 
        DB_TO_CATEGORY_MAP[event.category] || 
        'Conference'

      setFormData({
        title: event.title || '',
        description: event.description || '',
        category: event.category || 'tech',
        displayCategory: displayCategory,
        status: event.status || 'draft',
        date: dateStr,
        time: timeStr,
        venue: event.location_data?.venue_name || event.location_data?.address || '',
        city: event.location_data?.city || '',
        capacity: event.capacity || 100,
        price: event.price || 0,
        banner_url: event.banner_url || '',
      })
      
      // Load banner fit preference
      setBannerFit(event.meta_data?.banner_fit || 'cover')
      
      // Fetch tickets for this event
      try {
        const { ticketApi } = await import('../lib/api')
        const ticketResponse = await ticketApi.getEventTickets(id!)
        if (ticketResponse.data.tickets && ticketResponse.data.tickets.length > 0) {
          setTickets(ticketResponse.data.tickets.map((t: any) => ({
            id: t.id,
            name: t.name || '',
            description: t.description || '',
            price: t.price || 0,
            quantity: t.quantity || 0,
          })))
        } else {
          // Default ticket if none exist
          setTickets([{ name: 'General Admission', description: 'Standard entry ticket', price: 0, quantity: 100 }])
        }
      } catch (err) {
        console.error('Failed to fetch tickets:', err)
        setTickets([{ name: 'General Admission', description: 'Standard entry ticket', price: 0, quantity: 100 }])
      }
    } catch (error) {
      console.error('Failed to fetch event:', error)
      toast.error('Event not found')
      navigate('/dashboard')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    
    if (name === 'displayCategory') {
      // When display category changes, also update the DB category
      setFormData(prev => ({
        ...prev,
        displayCategory: value,
        category: CATEGORY_TO_DB_MAP[value] || 'social',
      }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const addTicket = () => {
    setTickets([...tickets, { name: '', description: '', price: 0, quantity: 50 }])
  }

  const removeTicket = (index: number) => {
    if (tickets.length > 1) {
      setTickets(tickets.filter((_, i) => i !== index))
    } else {
      toast.error('Event must have at least one ticket type')
    }
  }

  const updateTicket = (index: number, field: keyof TicketForm, value: string | number) => {
    const updated = [...tickets]
    updated[index] = { ...updated[index], [field]: value }
    setTickets(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }

    // Validate tickets
    const invalidTickets = tickets.filter(t => !t.name.trim() || t.quantity <= 0)
    if (invalidTickets.length > 0) {
      toast.error('All tickets must have a name and quantity greater than 0')
      return
    }

    setIsSaving(true)
    try {
      // Calculate minimum ticket price
      const minTicketPrice = tickets.length > 0 
        ? Math.min(...tickets.map(t => t.price)) 
        : 0

      const updatePayload = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        status: formData.status,
        date: `${formData.date}T${formData.time}:00`,
        capacity: Number(formData.capacity),
        price: minTicketPrice, // Auto-calculate from minimum ticket price
        banner_url: formData.banner_url,
        location_data: {
          venue_name: formData.venue,
          city: formData.city,
          address: formData.venue,
        },
        meta_data: {
          ...originalEvent?.meta_data,
          display_category: formData.displayCategory,
          banner_fit: bannerFit,
        },
        tickets, // Include tickets in update
      }

      console.log('📤 Update Payload:', updatePayload)

      await eventsApi.update(id!, updatePayload)
      toast.success('Event updated successfully!')
      navigate('/dashboard')
    } catch (error: any) {
      console.error('Update error:', error)
      toast.error(error.response?.data?.error || 'Failed to update event')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-teal-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading event...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors duration-200 mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            <h1 className="text-3xl md:text-4xl font-montserrat font-bold text-gray-900">
              Edit Event
            </h1>
            <p className="text-gray-600 mt-1">
              Update your event details
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Status Section - Prominent */}
            <div className="bg-white rounded-xl border-2 border-teal-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-teal-600" />
                <h2 className="text-lg font-semibold text-gray-900">Event Status</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Change the status to make your event visible to attendees
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {STATUS_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`relative flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      formData.status === option.value
                        ? 'border-teal-500 bg-teal-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={option.value}
                      checked={formData.status === option.value}
                      onChange={handleChange}
                      className="sr-only"
                    />
                    <div className={`p-2 rounded-lg ${option.color}`}>
                      <option.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{option.label}</p>
                      {option.value === 'published' && (
                        <p className="text-xs text-gray-500">Visible to everyone</p>
                      )}
                      {option.value === 'draft' && (
                        <p className="text-xs text-gray-500">Only you can see</p>
                      )}
                      {option.value === 'cancelled' && (
                        <p className="text-xs text-gray-500">Event is cancelled</p>
                      )}
                    </div>
                    {formData.status === option.value && (
                      <CheckCircle className="w-5 h-5 text-teal-600 absolute right-4" />
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Basic Info */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600" />
                Basic Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    placeholder="Enter event title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={5}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    placeholder="Describe your event..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Tag className="w-4 h-4 inline mr-1" />
                      Category
                    </label>
                    <select
                      name="displayCategory"
                      value={formData.displayCategory}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Users className="w-4 h-4 inline mr-1" />
                      Capacity
                    </label>
                    <input
                      type="number"
                      name="capacity"
                      value={formData.capacity}
                      onChange={handleChange}
                      min={1}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ₹ Price (Base)
                    </label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      min={0}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      placeholder="0 for free"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Date & Location */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-teal-600" />
                Date & Location
              </h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Date *
                    </label>
                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Time *
                    </label>
                    <input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Venue
                    </label>
                    <input
                      type="text"
                      name="venue"
                      value={formData.venue}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      placeholder="Venue name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      placeholder="City"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Media */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Image className="w-5 h-5 text-teal-600" />
                Event Banner
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Banner Image URL
                  </label>
                  <input
                    type="url"
                    name="banner_url"
                    value={formData.banner_url}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                
                {formData.banner_url && (
                  <div className="space-y-3">
                    <div className="rounded-lg overflow-hidden border-2 border-gray-200">
                      <img
                        src={formData.banner_url}
                        alt="Banner preview"
                        className="w-full h-64"
                        style={{ objectFit: bannerFit }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none'
                        }}
                      />
                    </div>
                    
                    {/* Banner Fit Control */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <label className="block text-sm font-medium text-gray-700 mb-3">Image Display Size</label>
                      <div className="flex gap-3">
                        {[{ value: 'cover', label: 'Fill (Cover)' }, { value: 'contain', label: 'Fit (Contain)' }, { value: 'fill', label: 'Stretch (Fill)' }].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setBannerFit(option.value as typeof bannerFit)}
                            className={`flex-1 px-3 py-2 rounded-lg border-2 text-sm font-medium transition-colors ${
                              bannerFit === option.value
                                ? 'border-teal-600 bg-teal-50 text-teal-700'
                                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {bannerFit === 'cover' && 'Image fills the area, may crop edges'}
                        {bannerFit === 'contain' && 'Entire image visible, may have empty space'}
                        {bannerFit === 'fill' && 'Image stretches to fill, may distort'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tickets Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-teal-600" />
                  Ticket Types
                </h2>
                <button
                  type="button"
                  onClick={addTicket}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Ticket
                </button>
              </div>
              
              <p className="text-sm text-gray-600 mb-4">
                Event price (₹{tickets.length > 0 ? Math.min(...tickets.map(t => t.price)) : 0}) is automatically set to the lowest ticket price.
              </p>

              <div className="space-y-4">
                {tickets.map((ticket, index) => (
                  <div key={index} className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-gray-900">Ticket {index + 1}</span>
                      {tickets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTicket(index)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
                        <input
                          type="text"
                          value={ticket.name}
                          onChange={(e) => updateTicket(index, 'name', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                          placeholder="e.g., VIP Pass"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                        <input
                          type="text"
                          value={ticket.description}
                          onChange={(e) => updateTicket(index, 'description', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                          placeholder="What's included"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Price (₹)</label>
                        <input
                          type="number"
                          value={ticket.price}
                          onChange={(e) => updateTicket(index, 'price', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                          min={0}
                          step="0.01"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Quantity *</label>
                        <input
                          type="number"
                          value={ticket.quantity}
                          onChange={(e) => updateTicket(index, 'quantity', parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                          min={1}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-between pt-4">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-8 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}
