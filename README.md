# 🌪️ VENTO - AI-Powered Event Management Platform

<div align="center">
  
  ![VENTO Banner](https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&h=400&fit=crop)
  
  **Discover, Create, and Experience Events Like Never Before**
  
  [![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
  [![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
  [![Razorpay](https://img.shields.io/badge/Razorpay-02042B?style=for-the-badge&logo=razorpay&logoColor=white)](https://razorpay.com/)
  
</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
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

**VENTO** is a next-generation, AI-powered event management platform that seamlessly connects event organizers with attendees. Whether you're hosting a tech conference, music festival, or intimate workshop, VENTO provides all the tools you need to create, manage, and discover amazing events.

### What Makes VENTO Special?

- 🤖 **AI-Powered Event Creation** - Generate event details using Google Gemini AI
- 🔍 **Natural Language Search** - Find events using conversational queries
- 💬 **RAG Chatbot** - Get instant answers about any event
- 🎟️ **Smart Ticketing** - Multiple ticket tiers with QR code verification
- 💳 **Secure Payments** - Integrated Razorpay checkout (India's #1 payment gateway)
- 📊 **Analytics Dashboard** - Track event performance in real-time

---

## ✨ Features

### For Attendees
- 🔎 Browse and search events with advanced filters
- 🎫 Book tickets with multiple tier options
- 📱 Mobile-friendly QR code tickets
- 💬 AI chatbot for event queries
- 📅 Personal event calendar
- 🔔 Event reminders and notifications

### For Organizers
- ➕ Create events with AI assistance
- 📊 Real-time analytics dashboard
- 🎟️ Flexible ticket management
- 👥 Attendee management
- 💰 Revenue tracking
- 📧 Attendee communication tools

### For Admins
- 👤 User management and moderation
- 📝 Content moderation
- 📈 Platform-wide analytics
- ⚙️ System configuration

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI Framework |
| TypeScript | Type Safety |
| Vite | Build Tool |
| Tailwind CSS | Styling |
| Framer Motion | Animations |
| Zustand | State Management |
| React Router v6 | Routing |
| Lucide React | Icons |
| React Hot Toast | Notifications |

### Backend
| Technology | Purpose |
|------------|---------|
| Node.js | Runtime |
| Express | Web Framework |
| TypeScript | Type Safety |
| Supabase | Database & Auth |
| Razorpay | Payments |
| Google Gemini | AI Features |
| Zod | Validation |
| QRCode | Ticket Generation |

### Infrastructure
| Service | Purpose |
|---------|---------|
| Supabase | PostgreSQL + Auth + Storage |
| Razorpay | Payment Processing |
| Google Cloud | AI/ML Services |

---

## 📁 Project Structure

```
vento/
├── backend/                    # Express.js API Server
│   ├── src/
│   │   ├── config/            # Configuration files
│   │   │   ├── supabase.ts    # Supabase client setup
│   │   │   ├── razorpay.ts    # Razorpay configuration
│   │   │   └── gemini.ts      # Google Gemini AI setup
│   │   ├── middleware/        # Express middleware
│   │   │   └── auth.ts        # JWT authentication
│   │   ├── routes/            # API routes
│   │   │   ├── auth.ts        # Authentication endpoints
│   │   │   ├── events.ts      # Event CRUD operations
│   │   │   ├── bookings.ts    # Booking management
│   │   │   ├── tickets.ts     # Ticket operations
│   │   │   ├── razorpay.ts    # Razorpay payments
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
│   │   │   ├── AI/            # AI components
│   │   │   └── Payment/       # Razorpay checkout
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
- [Razorpay](https://razorpay.com) - Payment Processing
- [Google Cloud](https://console.cloud.google.com) - Gemini AI API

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

# Razorpay Configuration (Get from: https://dashboard.razorpay.com/app/keys)
RAZORPAY_KEY_ID=rzp_test_your-key-id
RAZORPAY_KEY_SECRET=your-key-secret
RAZORPAY_WEBHOOK_SECRET=your-webhook-secret

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key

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

# Razorpay Configuration
VITE_RAZORPAY_KEY_ID=rzp_test_your-key-id
```

### Getting API Keys

#### Supabase
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Navigate to **Settings** > **API**
3. Copy your **Project URL** and **anon/public** key
4. Copy the **service_role** key (keep this secret!)

#### Razorpay
1. Go to [razorpay.com](https://razorpay.com) and create an account
2. Complete KYC verification (required for live mode)
3. Navigate to **Settings** > **API Keys**
4. Generate a new API key pair
5. Copy **Key ID** (starts with `rzp_test_` for test mode)
6. Copy **Key Secret** (keep this secret!)
7. For webhooks, go to **Settings** > **Webhooks** and set up your endpoint

#### Google Gemini
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an API key
3. Copy the key to your environment variables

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

### Payments Endpoints (Razorpay)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/razorpay/create-order` | Create Razorpay order |
| POST | `/razorpay/verify` | Verify payment signature |
| POST | `/razorpay/webhook` | Razorpay webhook |
| GET | `/razorpay/booking/:id` | Get booking payment status |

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
- [Razorpay](https://razorpay.com) for seamless payment processing in India
- [Google Gemini](https://ai.google.dev) for AI capabilities
- [Tailwind CSS](https://tailwindcss.com) for the utility-first CSS framework
- [Lucide](https://lucide.dev) for beautiful icons

---

<div align="center">
  
  **Built with ❤️ by the VENTO Team**
  
  [Report Bug](https://github.com/yourusername/vento/issues) · [Request Feature](https://github.com/yourusername/vento/issues)
  
</div>
