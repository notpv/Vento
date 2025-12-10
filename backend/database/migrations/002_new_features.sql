-- =====================================================
-- VENTO DATABASE MIGRATIONS
-- New tables and columns for enhanced features
-- Run this after the initial schema setup
-- =====================================================

-- =====================================================
-- IMPORTANT: Run this FIRST, then commit, then run the rest
-- =====================================================
-- Add new values to the event_status enum type
-- These must be committed before they can be used in indexes/queries
ALTER TYPE event_status ADD VALUE IF NOT EXISTS 'scheduled';
ALTER TYPE event_status ADD VALUE IF NOT EXISTS 'soldout';

-- =====================================================
-- STOP HERE! 
-- Click "Run" to commit the enum changes above.
-- Then run the rest of the migration in a NEW query.
-- =====================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. REFUNDS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.refunds (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    reason TEXT,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processed')),
    rejection_reason TEXT,
    approved_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    razorpay_refund_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for refunds
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own refunds" ON public.refunds
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Organizers can view refunds for their events" ON public.refunds
    FOR SELECT USING (
        booking_id IN (
            SELECT b.id FROM public.bookings b
            JOIN public.events e ON b.event_id = e.id
            WHERE e.organizer_id = auth.uid()
        )
    );

CREATE POLICY "Users can request refunds" ON public.refunds
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Organizers can update refunds" ON public.refunds
    FOR UPDATE USING (
        booking_id IN (
            SELECT b.id FROM public.bookings b
            JOIN public.events e ON b.event_id = e.id
            WHERE e.organizer_id = auth.uid()
        )
    );

-- =====================================================
-- 2. INVOICES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    tax_rate DECIMAL(5, 2) DEFAULT 18.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    billing_name VARCHAR(255),
    billing_email VARCHAR(255),
    billing_phone VARCHAR(20),
    billing_address TEXT,
    billing_city VARCHAR(100),
    billing_state VARCHAR(100),
    billing_pincode VARCHAR(10),
    gstin VARCHAR(20),
    status VARCHAR(50) DEFAULT 'generated' CHECK (status IN ('generated', 'sent', 'paid', 'cancelled')),
    pdf_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own invoices" ON public.invoices
    FOR SELECT USING (
        booking_id IN (
            SELECT id FROM public.bookings WHERE user_id = auth.uid()
        )
    );

-- =====================================================
-- 3. TICKET TRANSFERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.ticket_transfers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    from_user_id UUID NOT NULL REFERENCES auth.users(id),
    to_user_id UUID REFERENCES auth.users(id),
    recipient_email VARCHAR(255) NOT NULL,
    recipient_name VARCHAR(255),
    message TEXT,
    transfer_token VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled', 'expired')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for ticket transfers
ALTER TABLE public.ticket_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transfers" ON public.ticket_transfers
    FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "Users can create transfers for their bookings" ON public.ticket_transfers
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);

CREATE POLICY "Users can update their own transfers" ON public.ticket_transfers
    FOR UPDATE USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

-- =====================================================
-- 4. NOTIFICATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('booking', 'reminder', 'cancellation', 'refund', 'transfer', 'waitlist', 'update', 'system')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- RLS for notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications" ON public.notifications
    FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- 5. NOTIFICATION PREFERENCES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.notification_preferences (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email_bookings BOOLEAN DEFAULT TRUE,
    email_reminders BOOLEAN DEFAULT TRUE,
    email_updates BOOLEAN DEFAULT TRUE,
    email_marketing BOOLEAN DEFAULT FALSE,
    push_enabled BOOLEAN DEFAULT FALSE,
    reminder_hours INTEGER DEFAULT 24,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for notification preferences
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences" ON public.notification_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can upsert their own preferences" ON public.notification_preferences
    FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- 6. ADD COLUMNS TO EVENTS TABLE
-- =====================================================
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS scheduled_publish_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE;

-- NOTE: Enum values 'scheduled' and 'soldout' are added at the top of this file

-- =====================================================
-- 7. ADD COLUMNS TO BOOKINGS TABLE
-- =====================================================
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS invoice_generated BOOLEAN DEFAULT FALSE;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS refund_requested BOOLEAN DEFAULT FALSE;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS transferred BOOLEAN DEFAULT FALSE;

-- =====================================================
-- 8. INDEXES FOR PERFORMANCE
-- =====================================================
-- Event indexes
CREATE INDEX IF NOT EXISTS idx_events_scheduled ON public.events(scheduled_publish_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_events_organizer_status ON public.events(organizer_id, status);

-- Booking indexes
CREATE INDEX IF NOT EXISTS idx_bookings_event_status ON public.bookings(event_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user_status ON public.bookings(user_id, status);

-- Refund indexes
CREATE INDEX IF NOT EXISTS idx_refunds_booking ON public.refunds(booking_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);

-- Transfer indexes
CREATE INDEX IF NOT EXISTS idx_transfers_token ON public.ticket_transfers(transfer_token);
CREATE INDEX IF NOT EXISTS idx_transfers_status ON public.ticket_transfers(status, expires_at);

-- =====================================================
-- 9. FUNCTIONS FOR AUTOMATION
-- =====================================================

-- Function to process scheduled events
CREATE OR REPLACE FUNCTION process_scheduled_events()
RETURNS INTEGER AS $$
DECLARE
    published_count INTEGER;
BEGIN
    UPDATE public.events
    SET 
        status = 'published',
        published_at = NOW(),
        scheduled_publish_at = NULL,
        updated_at = NOW()
    WHERE 
        status = 'scheduled' 
        AND scheduled_publish_at <= NOW();
    
    GET DIAGNOSTICS published_count = ROW_COUNT;
    RETURN published_count;
END;
$$ LANGUAGE plpgsql;

-- Function to expire pending transfers
CREATE OR REPLACE FUNCTION expire_pending_transfers()
RETURNS INTEGER AS $$
DECLARE
    expired_count INTEGER;
BEGIN
    UPDATE public.ticket_transfers
    SET status = 'expired'
    WHERE 
        status = 'pending' 
        AND expires_at < NOW();
    
    GET DIAGNOSTICS expired_count = ROW_COUNT;
    RETURN expired_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 10. TRIGGERS
-- =====================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to relevant tables
DROP TRIGGER IF EXISTS update_refunds_updated_at ON public.refunds;
CREATE TRIGGER update_refunds_updated_at
    BEFORE UPDATE ON public.refunds
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER update_notification_preferences_updated_at
    BEFORE UPDATE ON public.notification_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE 'Vento database migration completed successfully!';
    RAISE NOTICE 'New tables: refunds, invoices, ticket_transfers, notifications, notification_preferences';
    RAISE NOTICE 'New columns added to events and bookings tables';
    RAISE NOTICE 'RLS policies and indexes created';
END $$;
