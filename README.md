# 🌪️ VENTO - AI-Powered Event Management Platform

<div align="center">
  
  ![VENTO Banner](https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&h=400&fit=crop)
  
  **Discover, Create, and Experience Events Like Never Before**
  
  [![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
  [![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
  [![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
  
</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Environment Setup](#-environment-setup)
- [Database Setup](#-database-setup)
- [Running the Application](#-running-the-application)
- [API Documentation](#-api-documentation)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

**VENTO** is a next-generation, AI-powered event management platform built for the Indian market that seamlessly connects event organizers with attendees. Whether you're hosting a tech conference, hackathon, music festival, or intimate workshop, VENTO provides all the tools you need to create, manage, and discover amazing events.

### What Makes VENTO Special?

- 🤖 **AI-Powered Event Creation** - Generate complete event details using Google Gemini/OpenRouter AI
- 🔍 **Natural Language Search** - Find events using conversational queries (e.g., "tech events in Bangalore")
- 💬 **Intelligent Chatbot (Eve)** - RAG-based chatbot with real-time event data
- 🏙️ **Smart City Recognition** - Automatically handles city name variations (Bangalore/Bengaluru, Mumbai/Bombay)
- 🎟️ **Multi-Tier Ticketing** - Flexible ticket types (VIP, General, Early Bird) with QR code generation
- 💳 **Payment Integration** - Razorpay & Stripe integration with mock payment fallback
- 📊 **Real-Time Analytics** - Track bookings, revenue, and attendee engagement
- 🌓 **Dark Mode** - Beautiful UI with light/dark theme support
- 📱 **Mobile Responsive** - Optimized for all devices
- ♿ **Accessible** - WCAG 2.1 compliant with keyboard navigation

---

## ✨ Features

### For Attendees
- 🔎 **Smart Event Discovery** - Browse events with AI-powered natural language search
- 🏙️ **City-Aware Search** - Automatically recognizes city variations (Bangalore = Bengaluru)
- 🎫 **Seamless Booking** - Book tickets with multiple tier options (VIP, General, Early Bird)
- 📱 **QR Code Tickets** - Download mobile-friendly tickets with QR codes
- 💬 **AI Chatbot (Eve)** - Ask questions about events and get instant answers
- 🔔 **Notifications** - Real-time updates about your bookings
- 📅 **My Tickets** - Manage all your event tickets in one place
- 🌐 **Social Sharing** - Share events on social media
- ⭐ **Reviews & Ratings** - Rate events and read other attendees' reviews
- 📥 **PDF Downloads** - Download tickets as PDF for offline access

### For Organizers
- ➕ **AI-Assisted Event Creation** - Generate event descriptions with Google Gemini
- 🎨 **Rich Event Pages** - Customizable event pages with banners and detailed info
- 🎟️ **Flexible Ticketing** - Create multiple ticket types with different pricing
- 👥 **Attendee Management** - Track registrations and check-ins
- 📊 **Analytics Dashboard** - Monitor sales, revenue, and attendee demographics
- 💰 **Payment Processing** - Integrated Razorpay & Stripe payment gateways
- 📧 **Email Notifications** - Automated confirmations and reminders
- ✏️ **Event Editing** - Update event details, tickets, and pricing anytime
- 💾 **Draft Mode** - Save events as drafts before publishing

### For Admins
- 👤 **User Management** - Manage users, organizers, and permissions
- 📝 **Content Moderation** - Review and approve events
- 📈 **Platform Analytics** - Platform-wide insights and metrics
- ⚙️ **System Configuration** - Configure settings and features

---

## 🏗️ Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │  Pages   │  │Components│  │  Zustand │  │   API    │    │
│  │          │  │          │  │  Store   │  │  Client  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
│       │             │             │             │           │
└───────┼─────────────┼─────────────┼─────────────┼───────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                          │
                    REST API (HTTPS)
                          │
┌─────────────────────────┼─────────────────────────────────────┐
│                  Backend (Express.js)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │  Routes  │  │Middleware│  │ Services │  │   AI     │    │
│  │          │  │          │  │          │  │  Engine  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
└───────┼─────────────┼─────────────┼─────────────┼───────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                          │
            ┌─────────────┼─────────────┐
            │             │             │
    ┌───────▼──────┐  ┌──▼──────┐  ┌──▼──────────┐
    │  Supabase    │  │OpenRouter│  │  Payment    │
    │              │  │   AI     │  │  Gateways   │
    │  - PostgreSQL│  │  - Gemini│  │ - Razorpay  │
    │  - Auth      │  │  - GPT   │  │ - Stripe    │
    │  - Storage   │  │          │  │             │
    └──────────────┘  └──────────┘  └─────────────┘
```

### Data Flow

1. **User Request** → Frontend (React)
2. **API Call** → Backend (Express) via REST
3. **Authentication** → JWT validation with Supabase Auth
4. **Business Logic** → Route handlers process requests
5. **AI Processing** (if needed) → OpenRouter/Gemini API
6. **Database Query** → Supabase PostgreSQL with RLS
7. **Response** → JSON data back to frontend
8. **UI Update** → React components re-render with new data

### Key Design Patterns

- **Repository Pattern** - Database abstraction layer
- **Service Layer** - Business logic separation
- **Middleware Chain** - Request processing pipeline
- **RAG (Retrieval-Augmented Generation)** - AI chatbot with real event data
- **Row Level Security (RLS)** - Database-level access control

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3.1 | UI Framework with hooks and concurrent features |
| **TypeScript** | 5.5.3 | Type-safe JavaScript with static analysis |
| **Vite** | 5.4.2 | Lightning-fast build tool and dev server |
| **Tailwind CSS** | 3.4.1 | Utility-first CSS framework |
| **Framer Motion** | 11.0.8 | Animation library for smooth transitions |
| **Zustand** | 4.5.2 | Lightweight state management |
| **React Router** | 6.22.3 | Client-side routing |
| **Lucide React** | 0.344.0 | Beautiful, consistent icons |
| **React Hot Toast** | 2.4.1 | Toast notifications |
| **Date-fns** | 3.3.1 | Modern date utility library |
| **Recharts** | 2.12.2 | Charting library for analytics |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | 18+ | JavaScript runtime |
| **Express** | 4.18.3 | Web application framework |
| **TypeScript** | 5.3.3 | Type-safe backend code |
| **Supabase Client** | 2.39.7 | Database and auth SDK |
| **Zod** | 3.22.4 | Schema validation |
| **CORS** | 2.8.5 | Cross-origin resource sharing |
| **Dotenv** | 16.4.5 | Environment variable management |
| **Express Rate Limit** | 7.1.5 | API rate limiting |
| **QRCode** | 1.5.3 | QR code generation for tickets |
| **tsx** | 4.7.1 | TypeScript execution for Node.js |

### Database & Services
| Service | Purpose |
|---------|---------|
| **Supabase (PostgreSQL)** | Primary database with RLS, real-time subscriptions |
| **Supabase Auth** | User authentication with JWT tokens |
| **Supabase Storage** | File uploads (event banners, profile pictures) |
| **OpenRouter AI** | AI gateway for multiple LLM providers |
| **Google Gemini** | Event generation and natural language processing |
| **Razorpay** | Payment gateway for India |
| **Stripe** | International payment processing |

### Development Tools
| Tool | Purpose |
|------|---------|
| **ESLint** | Code linting and style enforcement |
| **Prettier** | Code formatting |
| **Git** | Version control |
| **VS Code** | Recommended IDE |

---

## 📁 Project Structure

```
vento/
├── backend/                    # Express.js API Server
│   ├── src/
│   │   ├── config/            # Configuration files
│   │   │   ├── supabase.ts    # Supabase client setup
│   │   │   └── openrouter.ts  # OpenRouter AI setup
│   │   ├── middleware/        # Express middleware
│   │   │   └── auth.ts        # JWT authentication
│   │   ├── routes/            # API routes
│   │   │   ├── auth.ts        # Authentication endpoints
│   │   │   ├── events.ts      # Event CRUD operations
│   │   │   ├── bookings.ts    # Booking management
│   │   │   ├── tickets.ts     # Ticket operations
│   │   │   ├── payments.ts    # Mock payment processing
│   │   │   └── ai.ts          # AI-powered features
│   │   ├── types/             # TypeScript definitions
│   │   │   └── index.ts       # Zod schemas & types
│   │   └── index.ts           # Server entry point
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                   # React + Vite Application
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   │   ├── Layout/        # Layout components
│   │   │   ├── UI/            # UI components
│   │   │   ├── Auth/          # Auth components
│   │   │   ├── Events/        # Event components
│   │   │   └── AI/            # AI components
│   │   ├── pages/             # Page components
│   │   │   ├── Home.tsx
│   │   │   ├── Events.tsx
│   │   │   ├── EventDetails.tsx
│   │   │   ├── CreateEvent.tsx
│   │   │   ├── Dashboard/
│   │   │   └── ...
│   │   ├── store/             # Zustand stores
│   │   ├── lib/               # Utilities
│   │   ├── types/             # TypeScript types
│   │   └── App.tsx            # Root component
│   ├── package.json
│   └── vite.config.ts
│
├── database/                   # Database files
│   └── schema.sql             # PostgreSQL schema
│
└── README.md                  # This file
```

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0 or **yarn** >= 1.22.0
- **Git**

You'll also need accounts for:
- [Supabase](https://supabase.com) - Database & Authentication
- [OpenRouter](https://openrouter.ai) - AI API (Free tier available)

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/vento.git
cd vento
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## ⚙️ Environment Setup

### Backend Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# OpenRouter AI (Get from: https://openrouter.ai/keys)
OPENROUTER_API_KEY=sk-or-v1-your-api-key-here

# Mock Payments (set to true for development)
MOCK_PAYMENTS=true

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

### Frontend Environment Variables

Create a `.env` file in the `frontend` directory:

```env
# API Configuration
VITE_API_URL=http://localhost:3001/api

# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### Getting API Keys

#### Supabase
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Navigate to **Settings** > **API**
3. Copy your **Project URL** and **anon/public** key
4. Copy the **service_role** key (keep this secret!)

#### OpenRouter AI
1. Go to [OpenRouter](https://openrouter.ai/keys)
2. Sign in with Google/GitHub
3. Create a new API key
4. Copy the key (starts with `sk-or-v1-`)
5. The app uses free tier models by default (no charges)

---

## 🗄️ Database Setup

### 1. Create Supabase Tables

Navigate to your Supabase project's SQL Editor and run the schema:

```bash
# The schema is located at:
database/schema.sql
```

Or copy the contents and paste them into the Supabase SQL Editor.

### 2. Enable Row Level Security (RLS)

The schema includes RLS policies. Make sure RLS is enabled on all tables:

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
```

### 3. Set Up Storage Buckets

In Supabase Dashboard:
1. Go to **Storage**
2. Create buckets:
   - `avatars` - For user profile pictures
   - `event-banners` - For event images
3. Set bucket policies to allow authenticated uploads

### 4. Configure Authentication

In Supabase Dashboard:
1. Go to **Authentication** > **Providers**
2. Enable **Email** provider
3. Enable **Google** OAuth (optional)
4. Configure redirect URLs for your frontend

---

## 🏃 Running the Application

### Development Mode

#### Start Backend Server

```bash
cd backend
npm run dev
```

The backend will start at `http://localhost:3001`

#### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

The frontend will start at `http://localhost:5173`

### Production Build

#### Build Backend

```bash
cd backend
npm run build
npm start
```

#### Build Frontend

```bash
cd frontend
npm run build
npm run preview
```

### Running Both Concurrently

From the root directory, you can use:

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Or install `concurrently` and add a script to run both.

---

## 📚 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login user |
| POST | `/auth/logout` | Logout user |
| GET | `/auth/me` | Get current user |

### Events Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/events` | List all events |
| GET | `/events/:id` | Get event details |
| POST | `/events` | Create event (Organizer) |
| PUT | `/events/:id` | Update event |
| DELETE | `/events/:id` | Delete event |
| GET | `/events/my` | Get organizer's events |

### Bookings Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/bookings` | Create booking |
| GET | `/bookings/my` | Get user's bookings |
| GET | `/bookings/:id` | Get booking details |
| POST | `/bookings/:id/cancel` | Cancel booking |

### AI Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai/generate` | Generate event with AI |
| POST | `/ai/search` | Natural language search |
| POST | `/ai/chat` | Chat about event |

> **Note:** Payment processing currently uses a mock payment system for development. Production payment gateway integration is planned for future releases.

---

## 🌐 Deployment

### Backend Deployment (Railway/Render)

1. Push your code to GitHub
2. Connect your repository to Railway or Render
3. Set environment variables
4. Deploy!

### Frontend Deployment (Vercel/Netlify)

1. Push your code to GitHub
2. Connect your repository to Vercel or Netlify
3. Set build command: `npm run build`
4. Set output directory: `dist`
5. Add environment variables
6. Deploy!

### Docker Deployment

```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Style

- Use TypeScript for all new code
- Follow ESLint configuration
- Write meaningful commit messages
- Add tests for new features

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Supabase](https://supabase.com) for the amazing backend-as-a-service
- [OpenRouter](https://openrouter.ai) for free AI capabilities
- [Tailwind CSS](https://tailwindcss.com) for the utility-first CSS framework
- [Lucide](https://lucide.dev) for beautiful icons

---

<div align="center">
  
  **Built with ❤️ by the VENTO Team**
  
  [Report Bug](https://github.com/yourusername/vento/issues) · [Request Feature](https://github.com/yourusername/vento/issues)
  
</div>
