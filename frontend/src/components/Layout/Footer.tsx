import { Link } from 'react-router-dom'
import { Twitter, Linkedin, Mail, Instagram, Youtube, Calendar } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-teal-600 to-teal-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Calendar className="w-7 h-7 text-white" />
              <span className="text-xl font-montserrat font-bold text-white">Vento</span>
            </Link>
            <p className="text-white/95 text-sm max-w-md mb-6">
              Life's too short for boring weekends! Discover events that spark joy & create memories you'll actually want to share.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-white/80 hover:text-white transition-colors duration-300">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-white/80 hover:text-white transition-colors duration-300">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-white/80 hover:text-white transition-colors duration-300">
                <Youtube className="w-5 h-5" />
              </a>
              <a href="#" className="text-white/80 hover:text-white transition-colors duration-300">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="#" className="text-white/80 hover:text-white transition-colors duration-300">
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xl font-montserrat font-bold text-white mb-3">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/events" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Host an Event
                </Link>
              </li>
              <li>
                <Link to="/my-tickets" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  My Tickets
                </Link>
              </li>
              <li>
                <Link to="/events?category=hackathon" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Hackathons
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-xl font-montserrat font-bold text-white mb-3">Support</h3>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Help Center
                </a>
              </li>
              <li>
                <Link to="/privacy" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a href="mailto:hello@vento.in" className="text-white hover:text-white/80 transition-colors duration-300 text-sm">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Newsletter */}
        <div className="mt-10 pt-6 border-t border-teal-500/30">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-montserrat font-semibold text-white mb-1">Stay in the loop!</h4>
              <p className="text-white text-xs">Get the scoop on amazing events happening near you.</p>
            </div>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="your@email.com" 
                className="px-3 py-2 text-sm bg-white/10 border border-teal-400/30 rounded-lg text-white placeholder-teal-200 focus:outline-none focus:border-white focus:ring-2 focus:ring-white/20 transition-colors"
              />
              <button className="px-4 py-2 text-sm bg-white hover:bg-gray-100 text-teal-700 font-medium rounded-lg transition-colors">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-teal-500/30">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-white text-xs">
              © {new Date().getFullYear()} Vento. Made with love in India.
            </p>
            <p className="text-white text-xs">
              Where every moment becomes a memory!
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

