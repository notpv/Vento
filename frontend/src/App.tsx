import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence } from 'framer-motion'

// Layout
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'

// Pages
import Home from './pages/Home'
import Events from './pages/Events'
import EventDetails from './pages/EventDetails'
import Login from './pages/Login'
import Register from './pages/Register'
import CreateEvent from './pages/CreateEvent'
import MyTickets from './pages/MyTickets'
import BookingSuccess from './pages/BookingSuccess'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'
import { OrganizerDashboard, AdminDashboard } from './pages/Dashboard'

// Auth Store
import { useAuthStore } from './store/authStore'

function App() {
  const { user } = useAuthStore()
  
  // Render appropriate dashboard based on user role
  const DashboardComponent = user?.role === 'admin' ? AdminDashboard : OrganizerDashboard

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'glass text-dark-100',
          style: {
            background: 'rgba(15, 23, 42, 0.9)',
            color: '#f1f5f9',
            border: '1px solid rgba(71, 85, 105, 0.5)',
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
            <Route path="booking/success" element={<BookingSuccess />} />
            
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
    </>
  )
}

export default App
