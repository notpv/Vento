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
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { eventsApi, aiApi } from '../lib/api'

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

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Please describe your event first')
      return
    }

    setIsGenerating(true)
    try {
      const response = await aiApi.generate({ prompt: aiPrompt })
      const generated = response.data.event

      setFormData((prev) => ({
        ...prev,
        title: generated.title || prev.title,
        description: generated.description || prev.description,
        category: generated.category || prev.category,
        type: generated.type || prev.type,
      }))

      if (generated.tickets) {
        setTickets(generated.tickets)
      }

      toast.success('Event details generated with AI!')
    } catch (error) {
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

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const response = await eventsApi.create({
        ...formData,
        tickets,
      })

      toast.success('Event created successfully!')
      navigate(`/events/${response.data.event.id}`)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create event')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="container max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            <h1 className="text-3xl font-montserrat font-bold">Create Event</h1>
            <p className="text-dark-400">Fill in the details to create your event</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8 overflow-x-auto pb-2">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-shrink-0">
                <div
                  className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                    currentStep >= step.id
                      ? 'bg-primary-500 text-white'
                      : 'bg-dark-800 text-dark-400'
                  }`}
                >
                  <step.icon className="w-5 h-5" />
                  <span className="hidden sm:inline font-medium">{step.title}</span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-12 h-0.5 mx-2 ${
                      currentStep > step.id ? 'bg-primary-500' : 'bg-dark-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* AI Generator */}
          {currentStep === 1 && (
            <div className="card mb-6 border-primary-500/30">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-primary-400" />
                <h3 className="font-semibold">AI Event Generator</h3>
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe your event... (e.g., 'Tech conference about AI in Mumbai for 500 people')"
                  className="input-field flex-1"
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
          <div className="card">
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
                    <label className="block text-sm font-medium mb-2">Event Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="input-field"
                      placeholder="Give your event a catchy title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="input-field resize-none"
                      placeholder="Describe what your event is about..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium mb-2">Category *</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="input-field"
                      >
                        <option value="">Select category</option>
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Event Type *</label>
                      <div className="flex gap-4">
                        {(['social', 'technical'] as const).map((type) => (
                          <label
                            key={type}
                            className={`flex-1 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                              formData.type === type
                                ? 'border-primary-500 bg-primary-500/10'
                                : 'border-dark-700 hover:border-dark-600'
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
                            <span className="capitalize font-medium">{type}</span>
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
                      <label className="block text-sm font-medium mb-2">Date *</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                        <input
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Time *</label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                        <input
                          type="time"
                          value={formData.time}
                          onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Venue *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                      <input
                        type="text"
                        value={formData.venue}
                        onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                        className="input-field pl-10"
                        placeholder="Enter venue name and address"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium mb-2">City *</label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="input-field"
                        placeholder="e.g., Mumbai"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Capacity</label>
                      <div className="relative">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                        <input
                          type="number"
                          value={formData.capacity}
                          onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                          className="input-field pl-10"
                          min={1}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Banner Image URL</label>
                    <div className="relative">
                      <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                      <input
                        type="url"
                        value={formData.banner_url}
                        onChange={(e) => setFormData({ ...formData, banner_url: e.target.value })}
                        className="input-field pl-10"
                        placeholder="https://example.com/image.jpg"
                      />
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
                    <h3 className="font-semibold">Ticket Types</h3>
                    <button
                      onClick={addTicket}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Ticket
                    </button>
                  </div>

                  {tickets.map((ticket, index) => (
                    <div key={index} className="p-4 rounded-xl bg-dark-800/50 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Ticket {index + 1}</span>
                        {tickets.length > 1 && (
                          <button
                            onClick={() => removeTicket(index)}
                            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-dark-400 mb-1">Name *</label>
                          <input
                            type="text"
                            value={ticket.name}
                            onChange={(e) => updateTicket(index, 'name', e.target.value)}
                            className="input-field"
                            placeholder="e.g., VIP Pass"
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-dark-400 mb-1">Description</label>
                          <input
                            type="text"
                            value={ticket.description}
                            onChange={(e) => updateTicket(index, 'description', e.target.value)}
                            className="input-field"
                            placeholder="What's included"
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-dark-400 mb-1">Price (₹)</label>
                          <input
                            type="number"
                            value={ticket.price}
                            onChange={(e) => updateTicket(index, 'price', parseFloat(e.target.value) || 0)}
                            className="input-field"
                            min={0}
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-dark-400 mb-1">Quantity *</label>
                          <input
                            type="number"
                            value={ticket.quantity}
                            onChange={(e) => updateTicket(index, 'quantity', parseInt(e.target.value) || 0)}
                            className="input-field"
                            min={1}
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
                  <h3 className="text-xl font-semibold">Review Your Event</h3>

                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-dark-800/50">
                      <h4 className="text-sm text-dark-400 mb-2">Basic Info</h4>
                      <p className="text-lg font-semibold">{formData.title}</p>
                      <p className="text-dark-400 mt-1">{formData.description || 'No description'}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="px-2 py-1 rounded-full bg-primary-500/20 text-primary-400 text-xs">
                          {formData.category}
                        </span>
                        <span className="px-2 py-1 rounded-full bg-dark-700 text-xs capitalize">
                          {formData.type}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-dark-800/50">
                      <h4 className="text-sm text-dark-400 mb-2">Event Details</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-dark-400">Date:</span>
                          <p>{new Date(formData.date).toLocaleDateString('en-IN', { dateStyle: 'full' })}</p>
                        </div>
                        <div>
                          <span className="text-dark-400">Time:</span>
                          <p>{formData.time}</p>
                        </div>
                        <div>
                          <span className="text-dark-400">Venue:</span>
                          <p>{formData.venue}</p>
                        </div>
                        <div>
                          <span className="text-dark-400">City:</span>
                          <p>{formData.city}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-dark-800/50">
                      <h4 className="text-sm text-dark-400 mb-2">Tickets ({tickets.length})</h4>
                      <div className="space-y-2">
                        {tickets.map((ticket, index) => (
                          <div key={index} className="flex justify-between items-center">
                            <span>{ticket.name}</span>
                            <span className="font-medium">
                              {ticket.price === 0 ? 'Free' : `₹${ticket.price}`}
                              <span className="text-dark-400 text-sm ml-2">× {ticket.quantity}</span>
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
            <div className="flex justify-between mt-8 pt-6 border-t border-dark-700">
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
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="btn-primary flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Check className="w-5 h-5" />
                  )}
                  Create Event
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
