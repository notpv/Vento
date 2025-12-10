export interface Event {
  id: string
  organizer_id: string
  title: string
  description: string
  date: string
  time?: string
  end_date?: string
  venue?: string
  city?: string
  location_type: 'physical' | 'virtual' | 'hybrid'
  location_data: {
    address?: string
    city?: string
    venue_name?: string
    virtual_link?: string
    coordinates?: {
      lat: number
      lng: number
    }
  }
  price: number
  capacity: number
  banner_url?: string
  category: string
  type?: 'tech' | 'social' | 'technical'
  meta_data?: TechMetaData | SocialMetaData
  tags?: string[]
  status: 'draft' | 'published' | 'cancelled' | 'completed'
  created_at?: string
  updated_at?: string
  
  // Joined data
  users?: {
    id: string
    email: string
    full_name?: string
    profile_data?: {
      name?: string
      avatar_url?: string
    }
  }
  tickets?: Ticket[]
  booked_count?: number
  spots_left?: number
  
  // Analytics (for dashboard)
  bookings_count?: number
  tickets_sold?: number
  revenue?: number
}

export interface TechMetaData {
  prerequisites?: string[]
  tech_stack?: string[]
  laptop_required?: boolean
  difficulty_level?: 'beginner' | 'intermediate' | 'advanced'
}

export interface SocialMetaData {
  dress_code?: string
  age_limit?: number
  music_genre?: string
  food_included?: boolean
}

export interface Ticket {
  id: string
  event_id: string
  type: 'vip' | 'general' | 'early_bird'
  name: string
  price: number
  quantity: number
  sold: number
  description?: string
  benefits?: string[]
  created_at?: string
  
  // Computed
  available?: number
  is_sold_out?: boolean
}

export interface Booking {
  id: string
  user_id: string
  event_id: string
  ticket_id: string
  quantity: number
  status: 'pending' | 'confirmed' | 'cancelled' | 'refunded'
  payment_intent_id?: string
  qr_code_string?: string
  total_amount: number
  created_at?: string
  updated_at?: string
  
  // Joined data
  events?: Event
  tickets?: Ticket
}

export interface User {
  id: string
  email: string
  role: 'admin' | 'organizer' | 'attendee'
  full_name?: string
  phone?: string
  bio?: string
  avatar_url?: string
  is_banned?: boolean
  profile_data?: {
    name?: string
    avatar_url?: string
    phone?: string
    bio?: string
  }
  created_at?: string
  updated_at?: string
}

export interface TicketType {
  id?: string
  name: string
  description?: string
  price: number
  quantity: number
}

export interface AISearchResponse {
  events: Event[]
  parsed_filters: {
    city?: string
    category?: string
    price_max?: number
    price_min?: number
    date_from?: string
    date_to?: string
    keywords?: string[]
    location_type?: string
  }
  original_query: string
}

export interface AIGeneratedEvent {
  title: string
  description: string
  category: 'tech' | 'social'
  suggested_tags: string[]
  agenda: {
    time: string
    title: string
    description: string
  }[]
  meta_data: TechMetaData | SocialMetaData
  suggested_price_range: {
    min: number
    max: number
  }
  suggested_capacity: number
  suggested_duration_hours: number
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
