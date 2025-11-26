import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, 
  X, 
  User, 
  LogOut, 
  Ticket, 
  LayoutDashboard,
  Plus,
  ChevronDown
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { user, profile, signOut } = useAuthStore()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const isOrganizer = profile?.role === 'organizer' || profile?.role === 'admin'

  return (
    <nav className="sticky top-0 z-50 glass border-b border-dark-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <motion.div
              className="text-2xl font-montserrat font-bold gradient-text"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              VENTO
            </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/events" className="btn-ghost">
              Explore Events
            </Link>
            
            {user ? (
              <>
                {isOrganizer && (
                  <Link to="/dashboard" className="btn-ghost flex items-center gap-2">
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                )}
                <Link to="/my-tickets" className="btn-ghost flex items-center gap-2">
                  <Ticket className="w-4 h-4" />
                  My Tickets
                </Link>
                
                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-2 btn-ghost"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary-500 to-accent-500 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="hidden lg:block">
                      {profile?.profile_data?.name || user.email?.split('@')[0]}
                    </span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  
                  <AnimatePresence>
                    {showUserMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute right-0 mt-2 w-48 glass rounded-xl shadow-xl py-2"
                      >
                        <Link
                          to="/profile"
                          className="block px-4 py-2 hover:bg-dark-800/50 text-dark-200"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <User className="w-4 h-4 inline mr-2" />
                          Profile
                        </Link>
                        {isOrganizer && (
                          <Link
                            to="/create-event"
                            className="block px-4 py-2 hover:bg-dark-800/50 text-dark-200"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <Plus className="w-4 h-4 inline mr-2" />
                            Create Event
                          </Link>
                        )}
                        <button
                          onClick={() => {
                            setShowUserMenu(false)
                            handleSignOut()
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-dark-800/50 text-red-400"
                        >
                          <LogOut className="w-4 h-4 inline mr-2" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <Link to="/login" className="btn-ghost">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-dark-800/50"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass border-t border-dark-700/50"
          >
            <div className="px-4 py-4 space-y-2">
              <Link
                to="/events"
                className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                onClick={() => setIsOpen(false)}
              >
                Explore Events
              </Link>
              
              {user ? (
                <>
                  {isOrganizer && (
                    <>
                      <Link
                        to="/dashboard"
                        className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                        onClick={() => setIsOpen(false)}
                      >
                        Dashboard
                      </Link>
                      <Link
                        to="/create-event"
                        className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                        onClick={() => setIsOpen(false)}
                      >
                        Create Event
                      </Link>
                    </>
                  )}
                  <Link
                    to="/my-tickets"
                    className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                    onClick={() => setIsOpen(false)}
                  >
                    My Tickets
                  </Link>
                  <Link
                    to="/profile"
                    className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                    onClick={() => setIsOpen(false)}
                  >
                    Profile
                  </Link>
                  <button
                    onClick={() => {
                      setIsOpen(false)
                      handleSignOut()
                    }}
                    className="w-full text-left px-4 py-3 rounded-lg hover:bg-dark-800/50 text-red-400"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="block px-4 py-3 rounded-lg hover:bg-dark-800/50"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="block px-4 py-3 rounded-lg bg-gradient-to-r from-primary-500 to-accent-500 text-center"
                    onClick={() => setIsOpen(false)}
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
