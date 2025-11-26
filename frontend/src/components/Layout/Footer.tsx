import { Link } from 'react-router-dom'
import { Github, Twitter, Linkedin, Mail } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="relative z-10 glass border-t border-dark-700/50 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="text-2xl font-montserrat font-bold gradient-text">
              VENTO
            </Link>
            <p className="mt-4 text-dark-400 max-w-md">
              AI-powered event management platform for technical and social events. 
              Discover, create, and manage events with the power of artificial intelligence.
            </p>
            <div className="flex space-x-4 mt-6">
              <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                <Github className="w-5 h-5" />
              </a>
              <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-montserrat font-semibold text-dark-100 mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/events" className="text-dark-400 hover:text-primary-400 transition-colors">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-dark-400 hover:text-primary-400 transition-colors">
                  Host an Event
                </Link>
              </li>
              <li>
                <Link to="/my-tickets" className="text-dark-400 hover:text-primary-400 transition-colors">
                  My Tickets
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-montserrat font-semibold text-dark-100 mb-4">Support</h3>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-dark-400 hover:text-primary-400 transition-colors">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-dark-800">
          <p className="text-center text-dark-500 text-sm">
            © {new Date().getFullYear()} VENTO. Built with ❤️ for amazing events.
          </p>
        </div>
      </div>
    </footer>
  )
}
