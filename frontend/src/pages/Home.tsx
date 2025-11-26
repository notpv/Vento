import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Sparkles, Calendar, Users, Zap, ArrowRight, Code, Music } from 'lucide-react'
// AI API can be used for NLP search
import toast from 'react-hot-toast'

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setIsSearching(true)
    try {
      // Redirect to events page with search query
      window.location.href = `/events?q=${encodeURIComponent(searchQuery)}`
    } catch (error) {
      toast.error('Search failed. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }

  const features = [
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: 'AI-Powered Search',
      description: 'Find events using natural language. Just describe what you\'re looking for.',
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: 'Easy Event Creation',
      description: 'Create stunning events in minutes with AI-generated descriptions and tags.',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Seamless Ticketing',
      description: 'Secure payments with Stripe and instant QR code tickets.',
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'Smart Assistant',
      description: 'AI chatbot answers attendee questions about your event instantly.',
    },
  ]

  const categories = [
    {
      name: 'Tech Events',
      icon: <Code className="w-8 h-8" />,
      description: 'Hackathons, Workshops, Conferences',
      gradient: 'from-primary-500 to-blue-500',
      link: '/events?category=tech',
    },
    {
      name: 'Social Events',
      icon: <Music className="w-8 h-8" />,
      description: 'Parties, Concerts, Meetups',
      gradient: 'from-accent-500 to-pink-500',
      link: '/events?category=social',
    },
  ]

  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center px-4 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
        </div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-montserrat font-extrabold mb-6">
              <span className="gradient-text">Discover & Host</span>
              <br />
              <span className="text-dark-100">Amazing Events</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-dark-300 mb-8 max-w-2xl mx-auto"
          >
            AI-powered event management for technical and social gatherings. 
            Find your next experience or create one that inspires.
          </motion.p>

          {/* AI Search Bar */}
          <motion.form
            onSubmit={handleAISearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="relative max-w-2xl mx-auto mb-8"
          >
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary-500 via-accent-500 to-primary-500 rounded-2xl blur opacity-50 group-hover:opacity-75 transition duration-500" />
              <div className="relative flex items-center glass rounded-xl">
                <Search className="w-5 h-5 text-dark-400 ml-4" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Try "Tech hackathons in Bangalore this weekend"'
                  className="flex-1 bg-transparent px-4 py-4 text-dark-100 placeholder:text-dark-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className="m-2 px-6 py-2 bg-gradient-to-r from-primary-500 to-accent-500 rounded-lg font-medium text-white flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isSearching ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span className="hidden sm:inline">AI Search</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-wrap justify-center gap-4"
          >
            <Link to="/events" className="btn-primary flex items-center gap-2">
              Explore Events <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/register" className="btn-secondary">
              Start Hosting
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4">
              What Are You Looking For?
            </h2>
            <p className="text-dark-400">Choose your vibe and discover curated events</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Link
                  to={category.link}
                  className="block group"
                >
                  <div className="relative overflow-hidden rounded-2xl p-8 glass hover:border-dark-500 transition-all duration-300">
                    <div className={`absolute inset-0 bg-gradient-to-br ${category.gradient} opacity-10 group-hover:opacity-20 transition-opacity`} />
                    <div className="relative flex items-center gap-6">
                      <div className={`p-4 rounded-xl bg-gradient-to-br ${category.gradient} text-white`}>
                        {category.icon}
                      </div>
                      <div>
                        <h3 className="text-2xl font-montserrat font-bold mb-1">{category.name}</h3>
                        <p className="text-dark-400">{category.description}</p>
                      </div>
                      <ArrowRight className="w-6 h-6 ml-auto text-dark-500 group-hover:text-dark-300 group-hover:translate-x-2 transition-all" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-dark-900/50">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4">
              Powered by <span className="gradient-text">Artificial Intelligence</span>
            </h2>
            <p className="text-dark-400 max-w-2xl mx-auto">
              Experience event management like never before with cutting-edge AI features
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="card-hover"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-primary-400 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-montserrat font-semibold mb-2">{feature.title}</h3>
                <p className="text-dark-400 text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl p-12 text-center"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/20 via-accent-500/20 to-primary-500/20" />
            <div className="absolute inset-0 glass" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-montserrat font-bold mb-4">
                Ready to Create Something Amazing?
              </h2>
              <p className="text-dark-300 mb-8 max-w-xl mx-auto">
                Join thousands of organizers using VENTO to host unforgettable events.
              </p>
              <Link to="/register" className="btn-primary inline-flex items-center gap-2">
                Get Started for Free <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
