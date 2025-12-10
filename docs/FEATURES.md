# VENTO Features Guide

Comprehensive guide to all features in VENTO.

---

## Table of Contents

- [For Attendees](#for-attendees)
- [For Organizers](#for-organizers)
- [AI Features](#ai-features)
- [Admin Features](#admin-features)

---

## For Attendees

### 1. Event Discovery

#### Browse Events
- View all upcoming events on the **Events** page
- Filter by:
  - **Category**: Tech, Social
  - **City**: Auto-detects variations (Bangalore/Bengaluru)
  - **Price**: Free, Budget, Premium
  - **Date**: Today, Tomorrow, This Week, This Month
- Sort by: Date, Popularity, Price

#### AI-Powered Search
Located in the search bar on Events page.

**Example Queries:**
- "tech events in bangalore"
- "free events happening tomorrow"
- "music concerts in mumbai"
- "hackathons next week"

**How it works:**
- Natural language understanding
- Auto-detects city variations (Bombay → Mumbai, Bangalore → Bengaluru)
- Understands time references (tomorrow, next week)
- Recognizes categories from keywords

### 2. Event Details

Click any event to see:
- **Event Information**: Title, description, date, time, location
- **Organizer Profile**: Name, photo, contact
- **Ticket Options**: Multiple tiers (VIP, General, Early Bird)
- **Venue Details**: Map (if physical), online link (if virtual)
- **Reviews & Ratings**: See what others say
- **AI Chatbot**: Ask questions about the event

### 3. Ticket Booking

#### Book Tickets
1. Select ticket type (VIP, General, Early Bird)
2. Choose quantity
3. Click **"Get Tickets"**
4. Choose payment method:
   - Razorpay (India)
   - Stripe (International)
   - Mock Payment (Development)
5. Complete payment
6. Receive confirmation email with QR code

#### My Tickets
Access from navigation menu:
- View all your booked tickets
- Download QR codes
- Download PDF tickets
- Transfer tickets to others
- Request refunds

#### Ticket Features
- **QR Code**: Scannable at event entry
- **PDF Download**: Save for offline access
- **Email Receipt**: Automatic confirmation
- **Calendar Integration**: Add to calendar button

### 4. Social Features

#### Reviews & Ratings
After attending an event:
- Rate 1-5 stars
- Write a detailed review
- Help future attendees decide

#### Social Sharing
Share events on:
- WhatsApp
- Facebook
- Twitter
- LinkedIn
- Copy link

#### Waitlist
For sold-out events:
- Join waitlist
- Get notified if spots open up
- Automatic ticket reservation

### 5. Notifications

Real-time notifications for:
- Booking confirmations
- Upcoming event reminders (24hr before)
- Waitlist updates
- Cancellation confirmations
- Organizer announcements

---

## For Organizers

### 1. Event Creation

#### AI-Assisted Creation
Use the AI generator to create events quickly:

1. Click **"Create Event"**
2. Enter a prompt:
   - "A 2-day coding workshop in Bangalore for 100 people"
   - "Weekend music festival in Mumbai with 500 capacity"
3. AI generates:
   - Event title
   - Description
   - Suggested tags
   - Recommended price
4. Review and edit
5. Add remaining details

#### Manual Creation
4-step process:

**Step 1: Basic Information**
- Event title (max 200 characters)
- Category (Tech/Social)
- Date and time
- End date (optional)

**Step 2: Details**
- Rich text description
- Upload banner image
- Add tags
- Location:
  - Physical: City, venue name, address
  - Virtual: Meeting link
  - Hybrid: Both

**Step 3: Ticketing**
Create multiple ticket tiers:
- Type: VIP, General, Early Bird
- Name: Custom name
- Price: ₹0 (free) or paid
- Quantity: Available tickets
- Description: What's included
- Benefits: List perks

**Step 4: Review & Publish**
- Preview how event looks
- Choose:
  - **Save as Draft**: Edit later
  - **Publish**: Make it live immediately

### 2. Event Management

#### Edit Events
- Update any detail anytime
- Modify ticket prices and quantities
- Change banner image
- Update location/time
- Add/remove ticket tiers

#### Event Analytics
View in real-time:
- **Total Bookings**: Number of tickets sold
- **Revenue**: Total earnings
- **Capacity**: Seats filled vs available
- **Ticket Breakdown**: Sales by tier
- **Booking Timeline**: Graph of bookings over time
- **Attendee Demographics**: City, age, gender

#### Attendee Management
- View all registered attendees
- Download attendee list (CSV)
- Send bulk emails
- Check-in attendees (QR scanner)
- Track attendance

### 3. Draft Management

Save events as drafts:
- Work on multiple events
- Come back and edit later
- Publish when ready
- No time limit on drafts

### 4. Revenue Tracking

Monitor earnings:
- Total revenue per event
- Revenue by ticket type
- Payment method breakdown
- Refund tracking
- Payout status

---

## AI Features

### 1. AI Event Generator

**Location**: Create Event page

**How to use:**
1. Click "Generate with AI"
2. Enter natural description
3. Specify category (optional)
4. AI creates:
   - Professional title
   - Detailed description
   - Relevant tags
   - Price suggestion

**Example Prompts:**
- "A weekend photography workshop in Pune for beginners"
- "Tech conference about AI and machine learning in Delhi"
- "Charity marathon in Chennai for 1000 participants"

### 2. AI Search

**Location**: Events page search bar

**Capabilities:**
- Natural language understanding
- City name variation recognition
- Category auto-detection
- Time parsing
- Price filter detection

**Example Searches:**
| Query | Understanding |
|-------|---------------|
| "tech events in bangalore" | Category: tech, Cities: [Bangalore, Bengaluru] |
| "free events tomorrow" | Price: free, Time: tomorrow |
| "hackathons in bombay next week" | Category: tech, Cities: [Mumbai, Bombay], Time: week |

### 3. Event Chatbot

**Location**: Each event details page

**Eve - Event Virtual Expert**

Ask questions like:
- "What's the refund policy?"
- "Is parking available?"
- "What's included in the VIP ticket?"
- "Can I get a student discount?"
- "What time does the event start?"

**Features:**
- Accesses real event data
- Remembers conversation context
- Provides specific answers
- Links to relevant sections

### 4. General Assistant

**Location**: Floating chat bubble (bottom-right)

**Eve - Global Assistant**

Helps with platform navigation:
- "Show me events in my city"
- "Find cheap tech events"
- "How do I create an event?"
- "I want to become an organizer"

**Capabilities:**
- Searches event database
- Provides platform help
- Links to relevant pages
- Suggests events based on chat

---

## Admin Features

### 1. User Management

Access: Admin dashboard

**Capabilities:**
- View all users
- Search users by email/name
- Change user roles:
  - Attendee → Organizer
  - Organizer → Admin
  - Admin → Attendee
- Suspend/ban users
- View user activity

### 2. Event Moderation

**Review Events:**
- See all events (published + drafts)
- Approve/reject events
- Flag inappropriate content
- Edit event details
- Force publish/unpublish

**Moderation Queue:**
- New events pending review
- Reported events
- Events violating policies

### 3. Platform Analytics

**Dashboard Metrics:**
- Total users
- Total events
- Total bookings
- Total revenue
- Active users (daily/weekly/monthly)
- Popular categories
- Top cities
- Growth charts

**Reports:**
- Generate monthly reports
- Export data (CSV/Excel)
- Custom date ranges
- Filter by category/city

### 4. System Configuration

**Settings:**
- Platform fees
- Payment gateway config
- Email templates
- Feature flags
- Rate limits
- AI model selection

---

## Mobile Features

### Responsive Design
- Works on all screen sizes
- Touch-optimized navigation
- Mobile-friendly forms
- Swipe gestures

### PWA (Progressive Web App)
- Add to home screen
- Offline mode
- Push notifications
- App-like experience

### Mobile-Specific Features
- QR code scanning
- Location services
- Camera access (profile pic)
- Native share sheet
- Calendar integration

---

## Accessibility Features

### Keyboard Navigation
- Tab through all elements
- Keyboard shortcuts
- Skip to content
- Focus indicators

### Screen Reader Support
- ARIA labels
- Semantic HTML
- Alt text for images
- Descriptive links

### Visual Accessibility
- High contrast mode
- Dark mode toggle
- Font size adjustment
- Color-blind friendly

---

## Security Features

### Authentication
- JWT-based auth
- Session management
- Remember me option
- Password reset via email
- Email verification

### Data Protection
- Row Level Security (RLS)
- Encrypted passwords
- HTTPS only
- XSS protection
- CSRF tokens

### Payment Security
- PCI DSS compliance
- Tokenized payments
- No card data stored
- Secure payment gateways

---

## Upcoming Features

🚧 **In Development:**
- Multi-language support (Hindi, Tamil, Telugu)
- Mobile apps (iOS/Android)
- Live streaming integration
- Advanced analytics (AI insights)
- Subscription plans for organizers
- Team collaboration for organizers
- WhatsApp notifications
- Email marketing campaigns
- Referral program
- Loyalty rewards

---

## Tips & Best Practices

### For Attendees
✅ Enable notifications for event updates  
✅ Save tickets to Apple Wallet/Google Pay  
✅ Arrive early for QR code scanning  
✅ Leave reviews to help the community  

### For Organizers
✅ Use AI generator to save time  
✅ Upload high-quality banner images  
✅ Add multiple ticket tiers for flexibility  
✅ Update event details if plans change  
✅ Respond to attendee questions promptly  
✅ Send reminder emails before event  

---

## Need Help?

- 📖 Read the [Setup Guide](./SETUP.md)
- 🔌 Check [API Documentation](./API.md)
- 🐛 Report bugs on [GitHub Issues](https://github.com/DTC-Interns/Vento/issues)
