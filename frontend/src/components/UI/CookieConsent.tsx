import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Cookie, X, Settings, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

interface CookiePreferences {
  essential: boolean
  analytics: boolean
  marketing: boolean
}

const COOKIE_CONSENT_KEY = 'Vento_cookie_consent'
const COOKIE_PREFERENCES_KEY = 'Vento_cookie_preferences'

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true, // Always true, can't be disabled
    analytics: false,
    marketing: false,
  })

  useEffect(() => {
    // Check if user has already consented
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY)
    if (!consent) {
      // Show banner after a short delay
      const timer = setTimeout(() => setShowBanner(true), 1000)
      return () => clearTimeout(timer)
    } else {
      // Load saved preferences
      const savedPrefs = localStorage.getItem(COOKIE_PREFERENCES_KEY)
      if (savedPrefs) {
        setPreferences(JSON.parse(savedPrefs))
      }
    }
  }, [])

  const acceptAll = () => {
    const allAccepted = { essential: true, analytics: true, marketing: true }
    saveConsent(allAccepted)
  }

  const rejectNonEssential = () => {
    const essentialOnly = { essential: true, analytics: false, marketing: false }
    saveConsent(essentialOnly)
  }

  const saveCustomPreferences = () => {
    saveConsent(preferences)
  }

  const saveConsent = (prefs: CookiePreferences) => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'true')
    localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(prefs))
    setPreferences(prefs)
    setShowBanner(false)
    setShowSettings(false)

    // Dispatch event for other components to listen to
    window.dispatchEvent(new CustomEvent('cookieConsentChanged', { detail: prefs }))
  }

  const togglePreference = (key: keyof CookiePreferences) => {
    if (key === 'essential') return // Can't disable essential
    setPreferences(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-0 left-0 right-0 z-50 p-4"
        >
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
              {!showSettings ? (
                // Main Banner
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Cookie className="w-6 h-6 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        🍪 We use cookies
                      </h3>
                      <p className="text-gray-600 text-sm mb-4">
                        We use cookies to enhance your experience, analyze site traffic, and for marketing purposes. 
                        By clicking "Accept All", you consent to our use of cookies. Read our{' '}
                        <Link to="/privacy" className="text-teal-600 hover:underline">
                          Privacy Policy
                        </Link>{' '}
                        for more information.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={acceptAll}
                          className="btn-primary px-5 py-2 text-sm"
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Accept All
                        </button>
                        <button
                          onClick={rejectNonEssential}
                          className="btn-secondary px-5 py-2 text-sm"
                        >
                          Essential Only
                        </button>
                        <button
                          onClick={() => setShowSettings(true)}
                          className="btn-secondary px-5 py-2 text-sm"
                        >
                          <Settings className="w-4 h-4 mr-2" />
                          Customize
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={rejectNonEssential}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ) : (
                // Settings Panel
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Cookie Preferences</h3>
                    <button
                      onClick={() => setShowSettings(false)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4 mb-6">
                    {/* Essential Cookies */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <span className="text-gray-900 font-medium">Essential Cookies</span>
                          <span className="px-2 py-0.5 text-xs bg-teal-100 text-teal-700 rounded-full">
                            Always On
                          </span>
                        </div>
                        <div className="w-12 h-6 bg-teal-600 rounded-full flex items-center justify-end px-1 cursor-not-allowed">
                          <div className="w-4 h-4 bg-white rounded-full" />
                        </div>
                      </div>
                      <p className="text-gray-500 text-sm">
                        Required for authentication, security, and basic functionality. Cannot be disabled.
                      </p>
                    </div>

                    {/* Analytics Cookies */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-900 font-medium">Analytics Cookies</span>
                        <button
                          onClick={() => togglePreference('analytics')}
                          className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${
                            preferences.analytics ? 'bg-teal-600 justify-end' : 'bg-gray-300 justify-start'
                          }`}
                        >
                          <div className="w-4 h-4 bg-white rounded-full" />
                        </button>
                      </div>
                      <p className="text-gray-500 text-sm">
                        Help us understand how you use Vento to improve our platform.
                      </p>
                    </div>

                    {/* Marketing Cookies */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-900 font-medium">Marketing Cookies</span>
                        <button
                          onClick={() => togglePreference('marketing')}
                          className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${
                            preferences.marketing ? 'bg-teal-600 justify-end' : 'bg-gray-300 justify-start'
                          }`}
                        >
                          <div className="w-4 h-4 bg-white rounded-full" />
                        </button>
                      </div>
                      <p className="text-gray-500 text-sm">
                        Used for personalized recommendations and advertising.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => setShowSettings(false)}
                      className="btn-secondary px-5 py-2 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveCustomPreferences}
                      className="btn-primary px-5 py-2 text-sm"
                    >
                      Save Preferences
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Export helper functions
export const getCookiePreferences = (): CookiePreferences => {
  const saved = localStorage.getItem(COOKIE_PREFERENCES_KEY)
  if (saved) {
    return JSON.parse(saved)
  }
  return { essential: true, analytics: false, marketing: false }
}

export const hasConsentedToCookies = (): boolean => {
  return localStorage.getItem(COOKIE_CONSENT_KEY) === 'true'
}

