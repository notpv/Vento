import { Outlet } from 'react-router-dom'
import { useEffect } from 'react'
import { motion } from 'framer-motion'
import Navbar from './Navbar'
import Footer from './Footer'
import GlobalEve from '../AI/GlobalEve'
import { useAuthStore } from '../../store/authStore'
import LoadingScreen from '../UI/LoadingScreen'

export default function Layout() {
  const { initialize, isInitialized, isLoading } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  if (!isInitialized || isLoading) {
    return <LoadingScreen />
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gradient-to-br dark:from-gray-900 dark:via-slate-900 dark:to-gray-800">
      {/* Animated background gradient */}
      <div className="fixed inset-0 bg-hero-gradient opacity-50 dark:opacity-30 pointer-events-none" />
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-radial from-primary-500/10 dark:from-teal-500/5 via-transparent to-transparent animate-float" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-radial from-accent-500/10 dark:from-teal-400/5 via-transparent to-transparent animate-float" style={{ animationDelay: '3s' }} />
      </div>
      
      <Navbar />
      
      <motion.main 
        className="flex-1 relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
      >
        <Outlet />
      </motion.main>
      
      <Footer />
      
      {/* Global AI Assistant - Eve */}
      <GlobalEve />
    </div>
  )
}

