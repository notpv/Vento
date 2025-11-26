import { z } from 'zod';

// User types
export const UserRoleSchema = z.enum(['admin', 'organizer', 'attendee']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  role: UserRoleSchema,
  profile_data: z.object({
    name: z.string().optional(),
    avatar_url: z.string().url().optional(),
    phone: z.string().optional(),
    bio: z.string().optional(),
  }).optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});
export type User = z.infer<typeof UserSchema>;

// Event types
export const EventCategorySchema = z.enum(['tech', 'social']);
export type EventCategory = z.infer<typeof EventCategorySchema>;

export const LocationTypeSchema = z.enum(['physical', 'virtual', 'hybrid']);
export type LocationType = z.infer<typeof LocationTypeSchema>;

export const TechMetaDataSchema = z.object({
  prerequisites: z.array(z.string()).optional(),
  tech_stack: z.array(z.string()).optional(),
  laptop_required: z.boolean().optional(),
  difficulty_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

export const SocialMetaDataSchema = z.object({
  dress_code: z.string().optional(),
  age_limit: z.number().min(0).optional(),
  music_genre: z.string().optional(),
  food_included: z.boolean().optional(),
});

export const EventSchema = z.object({
  id: z.string().uuid(),
  organizer_id: z.string().uuid(),
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  date: z.string().datetime(),
  end_date: z.string().datetime().optional(),
  location_type: LocationTypeSchema,
  location_data: z.object({
    address: z.string().optional(),
    city: z.string().optional(),
    venue_name: z.string().optional(),
    virtual_link: z.string().url().optional(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }).optional(),
  }),
  price: z.number().min(0),
  capacity: z.number().min(1),
  banner_url: z.string().url().optional(),
  category: EventCategorySchema,
  meta_data: z.union([TechMetaDataSchema, SocialMetaDataSchema]).optional(),
  tags: z.array(z.string()).optional(),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).default('draft'),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});
export type Event = z.infer<typeof EventSchema>;

// Ticket types
export const TicketTypeSchema = z.enum(['vip', 'general', 'early_bird']);
export type TicketType = z.infer<typeof TicketTypeSchema>;

export const TicketSchema = z.object({
  id: z.string().uuid(),
  event_id: z.string().uuid(),
  type: TicketTypeSchema,
  name: z.string(),
  price: z.number().min(0),
  quantity: z.number().min(0),
  sold: z.number().min(0).default(0),
  description: z.string().optional(),
  benefits: z.array(z.string()).optional(),
  created_at: z.string().datetime().optional(),
});
export type Ticket = z.infer<typeof TicketSchema>;

// Booking types
export const BookingStatusSchema = z.enum(['pending', 'confirmed', 'cancelled', 'refunded']);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const BookingSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  event_id: z.string().uuid(),
  ticket_id: z.string().uuid(),
  quantity: z.number().min(1).default(1),
  status: BookingStatusSchema,
  payment_intent_id: z.string().optional(),
  qr_code_string: z.string().optional(),
  total_amount: z.number().min(0),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});
export type Booking = z.infer<typeof BookingSchema>;

// API Request/Response types
export const CreateEventRequestSchema = EventSchema.omit({ 
  id: true, 
  created_at: true, 
  updated_at: true 
});
export type CreateEventRequest = z.infer<typeof CreateEventRequestSchema>;

export const AISearchQuerySchema = z.object({
  query: z.string().min(3),
});

export const AIChatRequestSchema = z.object({
  message: z.string().min(1),
  eventId: z.string().uuid(),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
});

export const AIGenerateEventSchema = z.object({
  prompt: z.string().min(10),
  category: EventCategorySchema.optional(),
});
