import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  Users,
  Image,
  Ticket,
  Plus,
  Trash2,
  Check,
  Loader2,
  X,
  FileText,
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { eventsApi, aiApi } from '../lib/api'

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

// Map display categories to database enum values (tech or social)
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

const STEPS = [
  { id: 1, title: 'Basic Info', icon: Calendar },
  { id: 2, title: 'Details', icon: MapPin },
  { id: 3, title: 'Tickets', icon: Ticket },
  { id: 4, title: 'Review', icon: Check },
]

interface TicketForm {
  name: string
  description: string
  price: number
  quantity: number
}

export default function CreateEvent() {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    type: 'social' as 'social' | 'technical',
    date: '',
    time: '',
    venue: '',
    city: '',
    capacity: 100,
    banner_url: '',
  })

  const [tickets, setTickets] = useState<TicketForm[]>([
    { name: 'General Admission', description: 'Standard entry ticket', price: 0, quantity: 100 },
  ])

  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')
  const [bannerFit, setBannerFit] = useState<'cover' | 'contain' | 'fill'>('cover')

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Please describe your event first')
      return
    }

    setIsGenerating(true)
    try {
      const response = await aiApi.generate({ prompt: aiPrompt })
      const generated = response.data?.generated_event

      if (!generated) {
        toast.error('AI could not generate event details. Please try again.')
        return
      }

      console.log('🎯 AI Generated Event Data:', generated)

      // Only update title and description
      setFormData((prev) => ({
        ...prev,
        title: generated.title || prev.title,
        description: generated.description || prev.description,
      }))

      toast.success('Title and description generated with AI! 🎉')
      
    } catch (error) {
      console.error('AI Generation Error:', error)
      toast.error('Failed to generate event details')
    } finally {
      setIsGenerating(false)
    }
  }

  const addTicket = () => {
    setTickets([
      ...tickets,
      { name: '', description: '', price: 0, quantity: 50 },
    ])
  }

  const removeTicket = (index: number) => {
    if (tickets.length > 1) {
      setTickets(tickets.filter((_, i) => i !== index))
    }
  }

  const updateTicket = (index: number, field: keyof TicketForm, value: string | number) => {
    const updated = [...tickets]
    updated[index] = { ...updated[index], [field]: value }
    setTickets(updated)
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('Image size must be less than 5MB')
        return
      }
      
      setSelectedImage(file)
      
      // Create preview
      const reader = new FileReader()
      reader.onload = () => {
        setImagePreview(reader.result as string)
        setFormData({ ...formData, banner_url: '' }) // Clear URL when file is selected
      }
      reader.readAsDataURL(file)
    }
  }

  const clearImage = () => {
    setSelectedImage(null)
    setImagePreview('')
    setFormData({ ...formData, banner_url: '' })
  }

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!(formData.title && formData.category && formData.type)
      case 2:
        return !!(formData.date && formData.time && formData.venue && formData.city)
      case 3:
        return tickets.every((t) => t.name && t.quantity > 0)
      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 4))
    } else {
      toast.error('Please fill in all required fields')
    }
  }

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }

  const handleSubmit = async (status: 'draft' | 'published' = 'published') => {
    setIsSubmitting(true)
    try {
      let bannerUrl = formData.banner_url

      // If a file is selected, use the preview URL (in a real app, you'd upload to Cloudinary/S3)
      if (selectedImage && imagePreview) {
        bannerUrl = imagePreview
        // For demo purposes, we'll use the base64 image
        // In production, you would upload to a cloud storage service
      }

      // Calculate the minimum ticket price for the event's base price
      const minTicketPrice = tickets.length > 0 
        ? Math.min(...tickets.map(t => t.price)) 
        : 0

      // Transform the form data to match database schema
      const eventPayload = {
        title: formData.title,
        description: formData.description,
        category: CATEGORY_TO_DB_MAP[formData.category] || 'social',
        date: `${formData.date}T${formData.time}:00`,
        location_type: 'physical',
        location_data: {
          venue_name: formData.venue,
          city: formData.city,
          address: formData.venue
        },
        capacity: formData.capacity,
        price: minTicketPrice, // Set event price to minimum ticket price
        banner_url: bannerUrl,
        status, // Use the status parameter (draft or published)
        meta_data: {
          display_category: formData.category, // Store the original category for display
          banner_fit: bannerFit, // Store banner display preference
        },
        tickets,
      }

      console.log('📤 Event Payload:', eventPayload)

      const response = await eventsApi.create(eventPayload)

      if (status === 'draft') {
        toast.success('Event saved as draft!')
      } else {
        toast.success('Event published successfully!')
      }
      navigate(`/events/${response.data.event.id}`)
    } catch (error: any) {
      console.error('❌ Event Creation Error:', error)
      toast.error(error.response?.data?.error || 'Failed to create event')
    } finally {
      setIsSubmitting(false)
    }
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
            <h1 className="text-3xl md:text-4xl font-montserrat font-bold text-gray-900">Create Event</h1>
            <p className="text-gray-600 mt-1">Fill in the details to create your event</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8 overflow-x-auto pb-2">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-shrink-0">
                <button
                  onClick={() => {
                    // Allow navigation to any previous step or current step
                    if (step.id <= currentStep) {
                      setCurrentStep(step.id)
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                    currentStep >= step.id
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  } ${step.id <= currentStep ? 'cursor-pointer' : ''}`}
                  disabled={step.id > currentStep}
                >
                  <step.icon className="w-5 h-5" />
                  <span className="hidden sm:inline font-medium">{step.title}</span>
                </button>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-12 h-0.5 mx-2 ${
                      currentStep > step.id ? 'bg-teal-600' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* AI Generator */}
          {currentStep === 1 && (
            <div className="bg-white rounded-xl border border-teal-200 p-6 mb-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-teal-600" />
                <h3 className="font-semibold text-gray-900">AI Event Generator</h3>
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe your event... (e.g., 'Tech conference about AI in Mumbai for 500 people')"
                  className="flex-1 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <button
                  onClick={handleAIGenerate}
                  disabled={isGenerating}
                  className="btn-primary flex items-center gap-2 whitespace-nowrap"
                >
                  {isGenerating ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Sparkles className="w-5 h-5" />
                  )}
                  Generate
                </button>
              </div>
            </div>
          )}

          {/* Form Steps */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 shadow-sm">
            <AnimatePresence mode="wait">
              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Event Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      placeholder="Give your event a catchy title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
                      placeholder="Describe what your event is about..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                      <select
                        value={formData.category}
                        onChange={(e) => {
                          const category = e.target.value
                          const autoType = CATEGORY_TO_DB_MAP[category] || 'social'
                          setFormData({ 
                            ...formData, 
                            category,
                            type: autoType as 'social' | 'technical'
                          })
                        }}
                        className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      >
                        <option value="">Select category</option>
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Event Type *</label>
                      <div className="flex gap-4">
                        {(['social', 'technical'] as const).map((type) => (
                          <label
                            key={type}
                            className={`flex-1 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                              formData.type === type
                                ? 'border-teal-600 bg-teal-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name="type"
                              value={type}
                              checked={formData.type === type}
                              onChange={(e) => setFormData({ ...formData, type: e.target.value as 'social' | 'technical' })}
                              className="hidden"
                            />
                            <span className="capitalize font-medium text-gray-700">{type}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Details */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full pl-10 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Time *</label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="time"
                          value={formData.time}
                          onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                          className="w-full pl-10 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Venue *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={formData.venue}
                        onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                        className="w-full pl-10 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        placeholder="Enter venue name and address"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        placeholder="e.g., Mumbai"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Capacity</label>
                      <div className="relative">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="number"
                          value={formData.capacity}
                          onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                          className="w-full pl-10 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                          min={1}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Banner Image</label>
                    
                    {/* Image Preview */}
                    {(imagePreview || formData.banner_url) && (
                      <div className="mb-4 relative">
                        <img 
                          src={imagePreview || formData.banner_url} 
                          alt="Banner preview" 
                          className="w-full h-48 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={clearImage}
                          className="absolute top-2 right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Upload Options */}
                    <div className="space-y-3">
                      {/* File Upload */}
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Upload from computer</label>
                        <div className="relative">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageSelect}
                            className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                          />
                        </div>
                      </div>

                      {/* OR Separator */}
                      <div className="flex items-center">
                        <div className="flex-1 border-t border-gray-300"></div>
                        <span className="px-3 text-sm text-gray-500">OR</span>
                        <div className="flex-1 border-t border-gray-300"></div>
                      </div>

                      {/* URL Input */}
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Use image URL</label>
                        <div className="relative">
                          <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="url"
                            value={formData.banner_url}
                            onChange={(e) => {
                              setFormData({ ...formData, banner_url: e.target.value })
                              // Clear file selection when URL is entered
                              if (e.target.value) {
                                setSelectedImage(null)
                                setImagePreview('')
                              }
                            }}
                            disabled={!!selectedImage}
                            className="w-full pl-10 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                            placeholder="https://example.com/image.jpg"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Tickets */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">Ticket Types</h3>
                    <button
                      onClick={addTicket}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Ticket
                    </button>
                  </div>

                  {tickets.map((ticket, index) => (
                    <div key={index} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">Ticket {index + 1}</span>
                        {tickets.length > 1 && (
                          <button
                            onClick={() => removeTicket(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-gray-500 mb-1">Name *</label>
                          <input
                            type="text"
                            value={ticket.name}
                            onChange={(e) => updateTicket(index, 'name', e.target.value)}
                            className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                            placeholder="e.g., VIP Pass"
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-gray-500 mb-1">Description</label>
                          <input
                            type="text"
                            value={ticket.description}
                            onChange={(e) => updateTicket(index, 'description', e.target.value)}
                            className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                            placeholder="What's included"
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-gray-500 mb-1">Price (₹)</label>
                          <input
                            type="number"
                            value={ticket.price}
                            onChange={(e) => updateTicket(index, 'price', parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                            min={0}
                            step="0.01"
                            placeholder="0 for free"
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-gray-500 mb-1">Quantity *</label>
                          <input
                            type="number"
                            value={ticket.quantity}
                            onChange={(e) => updateTicket(index, 'quantity', parseInt(e.target.value) || 0)}
                            className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                            min={1}
                            step="1"
                            placeholder="Available tickets"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* Step 4: Review */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <h3 className="text-xl font-semibold text-gray-900">Review Your Event</h3>

                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                      <h4 className="text-sm text-gray-500 mb-2">Basic Info</h4>
                      <p className="text-lg font-semibold text-gray-900">{formData.title}</p>
                      <p className="text-gray-500 mt-1">{formData.description || 'No description'}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="px-2 py-1 rounded-full bg-teal-100 text-teal-700 text-xs">
                          {formData.category}
                        </span>
                        <span className="px-2 py-1 rounded-full bg-gray-200 text-gray-600 text-xs capitalize">
                          {formData.type}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                      <h4 className="text-sm text-gray-500 mb-2">Event Details</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Date:</span>
                          <p className="text-gray-900">{new Date(formData.date).toLocaleDateString('en-IN', { dateStyle: 'full' })}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Time:</span>
                          <p className="text-gray-900">{formData.time}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Venue:</span>
                          <p className="text-gray-900">{formData.venue}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">City:</span>
                          <p className="text-gray-900">{formData.city}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                      <h4 className="text-sm text-gray-500 mb-2">Tickets ({tickets.length})</h4>
                      <div className="space-y-2">
                        {tickets.map((ticket, index) => (
                          <div key={index} className="flex justify-between items-center">
                            <span className="text-gray-900">{ticket.name}</span>
                            <span className="font-medium text-gray-900">
                              {ticket.price === 0 ? 'Free' : `₹${ticket.price}`}
                              <span className="text-gray-500 text-sm ml-2">× {ticket.quantity}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={prevStep}
                disabled={currentStep === 1}
                className="btn-secondary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-5 h-5" />
                Previous
              </button>

              {currentStep < 4 ? (
                <button onClick={nextStep} className="btn-primary flex items-center gap-2">
                  Next
                  <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleSubmit('draft')}
                    disabled={isSubmitting}
                    className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit('published')}
                    disabled={isSubmitting}
                    className="btn-primary flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Check className="w-5 h-5" />
                    )}
                    Publish Event
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

