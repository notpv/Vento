import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence } from 'framer-motion'

// Layout
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'
import ScrollToTop from './components/UI/ScrollToTop'

// Pages
import Home from './pages/Home'
import Events from './pages/Events'
import EventDetails from './pages/EventDetails'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import CreateEvent from './pages/CreateEvent'
import EditEvent from './pages/EditEvent'
import MyTickets from './pages/MyTickets'
import BookingSuccess from './pages/BookingSuccess'
import Payment from './pages/Payment'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import { OrganizerDashboard, AdminDashboard } from './pages/Dashboard'

// Components
import CookieConsent from './components/UI/CookieConsent'
import ErrorBoundary from './components/UI/ErrorBoundary'

// Auth Store
import { useAuthStore } from './store/authStore'

function App() {
  const { user } = useAuthStore()
  
  // Render appropriate dashboard based on user role
  const DashboardComponent = user?.role === 'admin' ? AdminDashboard : OrganizerDashboard

  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Toaster
        position="top-right"
        toastOptions={{
          className: '',
          style: {},
          // Custom styles for light and dark mode
          success: {
            className: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-lg border border-gray-200 dark:border-gray-700',
          },
          error: {
            className: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-lg border border-gray-200 dark:border-gray-700',
          },
        }}
      />
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="events" element={<Events />} />
            <Route path="events/:id" element={<EventDetails />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="payment" element={<Payment />} />
            <Route path="booking-success" element={<BookingSuccess />} />
            <Route path="booking/success" element={<BookingSuccess />} />
            <Route path="privacy" element={<PrivacyPolicy />} />
            <Route path="terms" element={<TermsOfService />} />
            
            {/* Protected Routes */}
            <Route path="dashboard" element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <DashboardComponent />
              </ProtectedRoute>
            } />
            <Route path="create-event" element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <CreateEvent />
              </ProtectedRoute>
            } />
            <Route path="edit-event/:id" element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <EditEvent />
              </ProtectedRoute>
            } />
            <Route path="my-tickets" element={
              <ProtectedRoute>
                <MyTickets />
              </ProtectedRoute>
            } />
            <Route path="profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AnimatePresence>
      <CookieConsent />
    </ErrorBoundary>
  )
}

export default App

