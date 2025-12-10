# VENTO API Documentation

Base URL: `http://localhost:3001/api`

Production URL: `https://your-domain.com/api`

## Authentication

All authenticated endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## Authentication Endpoints

### Register User
**POST** `/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "profile_data": {
    "full_name": "John Doe",
    "phone": "+91 9876543210"
  }
}
```

**Response:** `201 Created`
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "attendee"
  },
  "session": {
    "access_token": "jwt-token",
    "refresh_token": "refresh-token"
  }
}
```

---

### Login
**POST** `/auth/login`

Authenticate and receive access token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response:** `200 OK`
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "attendee"
  },
  "session": {
    "access_token": "jwt-token",
    "refresh_token": "refresh-token"
  }
}
```

---

### Get Current User
**GET** `/auth/me`

Get authenticated user's profile.

**Headers:** Requires authentication

**Response:** `200 OK`
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "attendee",
    "profile_data": {
      "full_name": "John Doe",
      "phone": "+91 9876543210"
    }
  }
}
```

---

## Events Endpoints

### List Events
**GET** `/events`

Get all published events with optional filters.

**Query Parameters:**
- `category` - Filter by category (`tech` | `social`)
- `city` - Filter by city name
- `search` - Search in title and description
- `limit` - Number of results (default: 20)
- `offset` - Pagination offset

**Response:** `200 OK`
```json
{
  "events": [
    {
      "id": "uuid",
      "title": "Tech Conference 2025",
      "description": "Annual tech conference...",
      "date": "2025-12-20T10:00:00Z",
      "category": "tech",
      "price": 500,
      "capacity": 200,
      "location_data": {
        "city": "Bangalore",
        "venue_name": "Convention Center",
        "address": "MG Road, Bangalore"
      },
      "banner_url": "https://...",
      "organizer": {
        "id": "uuid",
        "email": "organizer@example.com"
      },
      "spots_left": 150,
      "tickets": [
        {
          "id": "uuid",
          "type": "general",
          "name": "General Admission",
          "price": 500,
          "quantity": 200,
          "sold": 50
        }
      ]
    }
  ],
  "total": 42
}
```

---

### Get Event Details
**GET** `/events/:id`

Get detailed information about a specific event.

**Response:** `200 OK`
```json
{
  "event": {
    "id": "uuid",
    "title": "Tech Conference 2025",
    "description": "Detailed description...",
    "date": "2025-12-20T10:00:00Z",
    "end_date": "2025-12-20T18:00:00Z",
    "category": "tech",
    "price": 500,
    "capacity": 200,
    "location_data": {
      "type": "physical",
      "city": "Bangalore",
      "venue_name": "Convention Center",
      "address": "MG Road, Bangalore"
    },
    "banner_url": "https://...",
    "tags": ["tech", "ai", "conference"],
    "organizer": {
      "id": "uuid",
      "email": "organizer@example.com",
      "profile_data": {
        "full_name": "Event Organizer",
        "company": "Tech Events Inc"
      }
    },
    "tickets": [...],
    "spots_left": 150
  }
}
```

---

### Create Event
**POST** `/events`

Create a new event (requires organizer role).

**Headers:** Requires authentication

**Request Body:**
```json
{
  "title": "My New Event",
  "description": "Event description...",
  "date": "2025-12-25T15:00:00Z",
  "end_date": "2025-12-25T20:00:00Z",
  "category": "tech",
  "location_type": "physical",
  "location_data": {
    "city": "Mumbai",
    "venue_name": "Event Hall",
    "address": "123 Street, Mumbai"
  },
  "capacity": 100,
  "banner_url": "https://...",
  "tags": ["workshop", "coding"],
  "status": "published",
  "tickets": [
    {
      "type": "general",
      "name": "General Admission",
      "price": 299,
      "quantity": 100,
      "description": "Standard entry ticket"
    }
  ]
}
```

**Response:** `201 Created`
```json
{
  "event": {
    "id": "uuid",
    "title": "My New Event",
    ...
  }
}
```

---

### Update Event
**PATCH** `/events/:id`

Update event details (organizer only).

**Headers:** Requires authentication

**Request Body:** Partial event object (same as create)

**Response:** `200 OK`

---

### Delete Event
**DELETE** `/events/:id`

Delete an event (organizer/admin only).

**Headers:** Requires authentication

**Response:** `204 No Content`

---

## Bookings Endpoints

### Create Booking
**POST** `/bookings`

Book tickets for an event.

**Headers:** Requires authentication

**Request Body:**
```json
{
  "event_id": "uuid",
  "ticket_id": "uuid",
  "quantity": 2,
  "payment_method": "razorpay"
}
```

**Response:** `201 Created`
```json
{
  "booking": {
    "id": "uuid",
    "event_id": "uuid",
    "ticket_id": "uuid",
    "quantity": 2,
    "total_amount": 1000,
    "status": "confirmed",
    "qr_code_string": "base64-qr-code",
    "created_at": "2025-12-10T..."
  },
  "event": {...}
}
```

---

### Get My Bookings
**GET** `/bookings/my`

Get all bookings for the authenticated user.

**Headers:** Requires authentication

**Response:** `200 OK`
```json
{
  "bookings": [
    {
      "id": "uuid",
      "event": {
        "id": "uuid",
        "title": "Tech Conference 2025",
        "date": "2025-12-20T10:00:00Z",
        ...
      },
      "ticket": {
        "name": "General Admission",
        "type": "general"
      },
      "quantity": 2,
      "total_amount": 1000,
      "status": "confirmed",
      "qr_code_string": "base64-qr-code"
    }
  ]
}
```

---

### Cancel Booking
**POST** `/bookings/:id/cancel`

Cancel a booking and request refund.

**Headers:** Requires authentication

**Response:** `200 OK`
```json
{
  "message": "Booking cancelled successfully",
  "booking": {
    "id": "uuid",
    "status": "cancelled"
  }
}
```

---

## AI Endpoints

### AI Event Search
**POST** `/ai/search`

Natural language search for events.

**Request Body:**
```json
{
  "query": "tech events in bangalore next week"
}
```

**Response:** `200 OK`
```json
{
  "events": [...],
  "ai_understanding": {
    "searchTerms": [],
    "cities": ["Bangalore", "Bengaluru", "Bengaluru Urban"],
    "category": "tech",
    "timeframe": "week",
    "intent": "Looking for tech events in Bangalore next week"
  },
  "original_query": "tech events in bangalore next week",
  "ai_powered": true
}
```

---

### Generate Event with AI
**POST** `/ai/generate-event`

Generate event details using AI.

**Headers:** Requires authentication

**Request Body:**
```json
{
  "prompt": "Create a 2-day AI hackathon in Mumbai for 200 people",
  "category": "tech"
}
```

**Response:** `200 OK`
```json
{
  "event": {
    "title": "AI Innovation Hackathon 2025",
    "description": "Join us for an intensive...",
    "tags": ["ai", "hackathon", "coding"],
    "suggested_price": 299,
    "suggested_capacity": 200
  }
}
```

---

### Event Chatbot
**POST** `/ai/chat`

Chat with AI about a specific event.

**Request Body:**
```json
{
  "message": "What's the refund policy?",
  "event_id": "uuid",
  "conversation_history": [
    {
      "role": "user",
      "content": "Tell me about this event"
    },
    {
      "role": "assistant",
      "content": "This is a tech conference..."
    }
  ]
}
```

**Response:** `200 OK`
```json
{
  "response": "The refund policy for this event is...",
  "event_id": "uuid",
  "ai_powered": true
}
```

---

### General Chatbot
**POST** `/ai/general-chat`

Chat with Eve (global assistant) about events.

**Request Body:**
```json
{
  "message": "Are there any free events in Delhi?",
  "conversation_history": []
}
```

**Response:** `200 OK`
```json
{
  "response": "Yes! I found 3 free events in Delhi...",
  "events": [...],
  "ai_understanding": {...},
  "ai_powered": true
}
```

---

## Error Responses

All endpoints return standard error responses:

**400 Bad Request**
```json
{
  "error": "Validation error message"
}
```

**401 Unauthorized**
```json
{
  "error": "Authentication required"
}
```

**403 Forbidden**
```json
{
  "error": "Not authorized to perform this action"
}
```

**404 Not Found**
```json
{
  "error": "Resource not found"
}
```

**500 Internal Server Error**
```json
{
  "error": "Internal server error"
}
```

---

## Rate Limiting

- **General endpoints**: 100 requests per 15 minutes
- **AI endpoints**: 20 requests per 15 minutes
- **Authentication endpoints**: 10 requests per 15 minutes

Rate limit headers:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset timestamp
