import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, ChevronDown, ExternalLink } from 'lucide-react'

interface AddToCalendarProps {
  event: {
    title: string
    description: string
    date: string
    end_date?: string
    location_data?: {
      venue_name?: string
      address?: string
      city?: string
    }
    location_type?: string
  }
}

export default function AddToCalendar({ event }: AddToCalendarProps) {
  const [isOpen, setIsOpen] = useState(false)

  const startDate = new Date(event.date)
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000) // Default 2 hours

  const formatDateForICS = (date: Date): string => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }

  const formatDateForGoogle = (date: Date): string => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  }

  const getLocation = (): string => {
    if (event.location_type === 'virtual') {
      return 'Online Event'
    }
    const parts = [
      event.location_data?.venue_name,
      event.location_data?.address,
      event.location_data?.city
    ].filter(Boolean)
    return parts.join(', ') || 'TBD'
  }

  const cleanDescription = (desc: string): string => {
    // Remove HTML tags and limit length
    return desc.replace(/<[^>]*>/g, '').substring(0, 500)
  }

  // Generate ICS file content
  const generateICS = (): string => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Vento//Event Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `DTSTART:${formatDateForICS(startDate)}`,
      `DTEND:${formatDateForICS(endDate)}`,
      `SUMMARY:${event.title}`,
      `DESCRIPTION:${cleanDescription(event.description).replace(/\n/g, '\\n')}`,
      `LOCATION:${getLocation()}`,
      `URL:${window.location.href}`,
      'STATUS:CONFIRMED',
      `UID:${Date.now()}@Vento.app`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')
    return ics
  }

  // Download ICS file
  const downloadICS = () => {
    const ics = generateICS()
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${event.title.replace(/[^a-z0-9]/gi, '_')}.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setIsOpen(false)
  }

  // Google Calendar URL
  const getGoogleCalendarUrl = (): string => {
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${formatDateForGoogle(startDate)}/${formatDateForGoogle(endDate)}`,
      details: cleanDescription(event.description),
      location: getLocation(),
      sprop: 'website:Vento.app'
    })
    return `https://calendar.google.com/calendar/render?${params.toString()}`
  }

  // Outlook Calendar URL
  const getOutlookUrl = (): string => {
    const params = new URLSearchParams({
      path: '/calendar/action/compose',
      rru: 'addevent',
      subject: event.title,
      body: cleanDescription(event.description),
      location: getLocation(),
      startdt: startDate.toISOString(),
      enddt: endDate.toISOString()
    })
    return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`
  }

  // Yahoo Calendar URL
  const getYahooUrl = (): string => {
    const formatYahooDate = (date: Date): string => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    }
    const params = new URLSearchParams({
      v: '60',
      title: event.title,
      st: formatYahooDate(startDate),
      et: formatYahooDate(endDate),
      desc: cleanDescription(event.description),
      in_loc: getLocation()
    })
    return `https://calendar.yahoo.com/?${params.toString()}`
  }

  const calendarOptions = [
    {
      name: 'Google Calendar',
      icon: '📅',
      action: () => {
        window.open(getGoogleCalendarUrl(), '_blank')
        setIsOpen(false)
      }
    },
    {
      name: 'Apple Calendar',
      icon: '🍎',
      action: downloadICS
    },
    {
      name: 'Outlook',
      icon: '📧',
      action: () => {
        window.open(getOutlookUrl(), '_blank')
        setIsOpen(false)
      }
    },
    {
      name: 'Yahoo Calendar',
      icon: '📆',
      action: () => {
        window.open(getYahooUrl(), '_blank')
        setIsOpen(false)
      }
    },
    {
      name: 'Download .ics',
      icon: '⬇️',
      action: downloadICS
    }
  ]

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-secondary flex items-center gap-2 px-4 py-2"
      >
        <Calendar className="w-4 h-4" />
        <span>Add to Calendar</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            
            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute right-0 top-full mt-2 w-56 z-50"
            >
              <div className="bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
                <div className="p-2">
                  {calendarOptions.map((option) => (
                    <button
                      key={option.name}
                      onClick={option.action}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors text-left"
                    >
                      <span className="text-lg">{option.icon}</span>
                      <span className="text-gray-700 text-sm">{option.name}</span>
                      {option.name !== 'Download .ics' && option.name !== 'Apple Calendar' && (
                        <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

