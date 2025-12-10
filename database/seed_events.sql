-- =====================================================
-- VENTO - Seed 100 Sample Events
-- Run this in Supabase SQL Editor
-- =====================================================

-- IMPORTANT: First, you need a user to be the organizer
-- This script will:
-- 1. Create a system organizer user (or use existing one)
-- 2. Insert 100 events
-- 3. Create tickets for each event

-- Step 1: Create or get the organizer user
-- If you already have a user, replace the INSERT with their UUID

DO $$
DECLARE
    organizer_uuid UUID;
    event_uuid UUID;
    i INTEGER;
    event_date TIMESTAMPTZ;
    event_title TEXT;
    event_desc TEXT;
    event_category event_category;
    event_price DECIMAL;
    event_capacity INTEGER;
    city_name TEXT;
    venue_name TEXT;
    loc_type location_type;
    banner TEXT;
    tags_arr TEXT[];
BEGIN
    -- Check if we have any organizer user
    SELECT id INTO organizer_uuid FROM public.users WHERE role IN ('organizer', 'admin') LIMIT 1;
    
    -- If no organizer exists, we need to create one via auth.users first
    -- For seeding, we'll use a workaround - update an existing user to organizer
    IF organizer_uuid IS NULL THEN
        -- Try to get any user and make them an organizer
        SELECT id INTO organizer_uuid FROM public.users LIMIT 1;
        
        IF organizer_uuid IS NOT NULL THEN
            UPDATE public.users SET role = 'organizer' WHERE id = organizer_uuid;
        ELSE
            RAISE EXCEPTION 'No users found. Please create a user account first by signing up on the website.';
        END IF;
    END IF;
    
    RAISE NOTICE 'Using organizer ID: %', organizer_uuid;

    -- Arrays for random data
    -- Tech event titles
    FOR i IN 1..100 LOOP
        -- Generate random date between now and 6 months from now
        event_date := NOW() + (random() * 180 || ' days')::INTERVAL + (random() * 12 || ' hours')::INTERVAL;
        
        -- Alternate between tech and social
        IF i % 2 = 0 THEN
            event_category := 'tech';
        ELSE
            event_category := 'social';
        END IF;
        
        -- Random city
        city_name := (ARRAY['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh', 'Kochi', 'Goa', 'Indore', 'Bhopal'])[floor(random() * 15 + 1)];
        
        -- Random location type
        loc_type := (ARRAY['physical', 'virtual', 'hybrid']::location_type[])[floor(random() * 3 + 1)];
        
        -- Random capacity
        event_capacity := (ARRAY[50, 100, 150, 200, 300, 500, 1000])[floor(random() * 7 + 1)];
        
        -- Random price (some free events)
        IF random() < 0.3 THEN
            event_price := 0;
        ELSE
            event_price := (ARRAY[199, 299, 499, 799, 999, 1499, 1999, 2499, 2999])[floor(random() * 9 + 1)];
        END IF;
        
        -- Set title, description, venue, banner based on category and index
        IF event_category = 'tech' THEN
            event_title := (ARRAY[
                'AI & Machine Learning Summit',
                'Full Stack Development Bootcamp',
                'Cloud Computing Workshop',
                'Blockchain & Web3 Conference',
                'DevOps Masterclass',
                'Python for Data Science',
                'React & Next.js Workshop',
                'Cybersecurity Fundamentals',
                'Mobile App Development with Flutter',
                'System Design Workshop',
                'Kubernetes Deep Dive',
                'AWS Solutions Architect Training',
                'GraphQL API Development',
                'Microservices Architecture',
                'Tech Startup Pitch Day',
                'Open Source Contribution Day',
                'JavaScript Conference',
                'Database Optimization Workshop',
                'UI/UX Design Sprint',
                'IoT Innovation Summit'
            ])[((i - 1) % 20) + 1] || ' ' || city_name;
            
            event_desc := 'Join us for an exciting ' || event_title || '. This event features hands-on workshops, expert speakers, and networking opportunities with industry professionals. Perfect for developers, engineers, and tech enthusiasts looking to level up their skills. Topics include latest trends, best practices, and real-world case studies. Refreshments and lunch will be provided. Certificate of participation included.';
            
            venue_name := (ARRAY['Tech Hub', 'Innovation Center', 'Startup Campus', 'Code Arena', 'Developer Den', 'Digital Lounge', 'IT Park Auditorium', 'Incubation Center', 'CoWork Space', 'Tech Tower'])[floor(random() * 10 + 1)];
            
            banner := (ARRAY[
                'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800',
                'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800',
                'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
                'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800',
                'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800',
                'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
                'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=800',
                'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800',
                'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800',
                'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800'
            ])[floor(random() * 10 + 1)];
            
            tags_arr := (ARRAY[
                ARRAY['AI', 'ML', 'Python', 'TensorFlow'],
                ARRAY['JavaScript', 'React', 'Node.js', 'Web Dev'],
                ARRAY['AWS', 'Cloud', 'DevOps', 'Infrastructure'],
                ARRAY['Blockchain', 'Web3', 'Crypto', 'DeFi'],
                ARRAY['Docker', 'Kubernetes', 'CI/CD', 'DevOps'],
                ARRAY['Python', 'Data Science', 'Analytics', 'Pandas'],
                ARRAY['TypeScript', 'Next.js', 'Fullstack', 'Frontend'],
                ARRAY['Security', 'Hacking', 'Pentesting', 'InfoSec'],
                ARRAY['Flutter', 'Dart', 'Mobile', 'Cross-platform'],
                ARRAY['Architecture', 'Scalability', 'Design', 'Backend']
            ])[((i - 1) % 10) + 1];
        ELSE
            event_title := (ARRAY[
                'Live Music Night',
                'Stand-up Comedy Show',
                'Food & Wine Festival',
                'Art Exhibition Opening',
                'Networking Mixer',
                'Dance Workshop',
                'Photography Walk',
                'Book Club Meetup',
                'Yoga & Wellness Retreat',
                'Cultural Festival',
                'Film Screening Night',
                'Poetry Open Mic',
                'Sports Tournament',
                'Gaming Convention',
                'Fashion Show',
                'Cooking Masterclass',
                'Craft Beer Festival',
                'Jazz Evening',
                'Startup Networking Night',
                'Charity Gala'
            ])[((i - 1) % 20) + 1] || ' - ' || city_name;
            
            event_desc := 'Experience the best of ' || event_title || '! This exciting event brings together people from all walks of life for an unforgettable experience. Enjoy great entertainment, meet new friends, and create lasting memories. Whether you''re a regular or first-timer, there''s something for everyone. Food and beverages available. Dress code: Smart casual. Early bird tickets available!';
            
            venue_name := (ARRAY['The Grand Ballroom', 'Sky Lounge', 'Rooftop Garden', 'Cultural Center', 'Art Gallery', 'Open Air Theatre', 'Convention Hall', 'Club House', 'Beach Arena', 'Garden Pavilion'])[floor(random() * 10 + 1)];
            
            banner := (ARRAY[
                'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
                'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800',
                'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800',
                'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
                'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800',
                'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800',
                'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
                'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
                'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800',
                'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=800'
            ])[floor(random() * 10 + 1)];
            
            tags_arr := (ARRAY[
                ARRAY['Music', 'Live', 'Concert', 'Entertainment'],
                ARRAY['Comedy', 'Standup', 'Laughter', 'Entertainment'],
                ARRAY['Food', 'Wine', 'Festival', 'Culinary'],
                ARRAY['Art', 'Exhibition', 'Gallery', 'Culture'],
                ARRAY['Networking', 'Business', 'Professionals', 'Meetup'],
                ARRAY['Dance', 'Fitness', 'Workshop', 'Movement'],
                ARRAY['Photography', 'Art', 'Creative', 'Walk'],
                ARRAY['Books', 'Reading', 'Literature', 'Discussion'],
                ARRAY['Yoga', 'Wellness', 'Health', 'Mindfulness'],
                ARRAY['Culture', 'Festival', 'Tradition', 'Community']
            ])[((i - 1) % 10) + 1];
        END IF;
        
        -- Insert event
        INSERT INTO public.events (
            organizer_id,
            title,
            description,
            date,
            end_date,
            location_type,
            location_data,
            price,
            capacity,
            banner_url,
            category,
            meta_data,
            tags,
            status
        ) VALUES (
            organizer_uuid,
            event_title,
            event_desc,
            event_date,
            event_date + INTERVAL '4 hours',
            loc_type,
            jsonb_build_object(
                'city', city_name,
                'venue_name', venue_name,
                'address', floor(random() * 999 + 1)::TEXT || ' ' || venue_name || ' Street, ' || city_name
            ),
            event_price,
            event_capacity,
            banner,
            event_category,
            CASE 
                WHEN event_category = 'tech' THEN 
                    jsonb_build_object(
                        'prerequisites', ARRAY['Basic programming knowledge'],
                        'tech_stack', tags_arr,
                        'laptop_required', random() > 0.5,
                        'difficulty_level', (ARRAY['beginner', 'intermediate', 'advanced'])[floor(random() * 3 + 1)]
                    )
                ELSE 
                    jsonb_build_object(
                        'dress_code', (ARRAY['Casual', 'Smart Casual', 'Formal', 'Theme Based'])[floor(random() * 4 + 1)],
                        'age_limit', (ARRAY[0, 18, 21])[floor(random() * 3 + 1)],
                        'food_included', random() > 0.5
                    )
            END,
            tags_arr,
            'published'
        ) RETURNING id INTO event_uuid;
        
        -- Insert tickets for each event
        -- General Admission
        INSERT INTO public.tickets (event_id, type, name, price, quantity, description, benefits)
        VALUES (
            event_uuid,
            'general',
            'General Admission',
            event_price,
            floor(event_capacity * 0.6),
            'Standard entry to the event',
            ARRAY['Event access', 'Refreshments']
        );
        
        -- Early Bird (cheaper)
        IF event_price > 0 THEN
            INSERT INTO public.tickets (event_id, type, name, price, quantity, description, benefits)
            VALUES (
                event_uuid,
                'early_bird',
                'Early Bird',
                floor(event_price * 0.7),
                floor(event_capacity * 0.2),
                'Limited early bird tickets at discounted price',
                ARRAY['Event access', 'Refreshments', 'Early bird discount']
            );
        END IF;
        
        -- VIP (more expensive)
        IF event_price > 0 THEN
            INSERT INTO public.tickets (event_id, type, name, price, quantity, description, benefits)
            VALUES (
                event_uuid,
                'vip',
                'VIP Pass',
                floor(event_price * 1.5),
                floor(event_capacity * 0.1),
                'Premium VIP experience with exclusive benefits',
                ARRAY['Priority seating', 'Meet & greet', 'Exclusive swag', 'Networking dinner', 'Certificate']
            );
        END IF;
        
        RAISE NOTICE 'Created event %: %', i, event_title;
    END LOOP;
    
    RAISE NOTICE '✅ Successfully created 100 events with tickets!';
END $$;

-- Verify the events were created
SELECT COUNT(*) as total_events FROM public.events WHERE status = 'published';
SELECT COUNT(*) as total_tickets FROM public.tickets;

-- Show first 5 events as sample
SELECT 
    e.title, 
    e.category, 
    e.date, 
    e.price, 
    e.location_data->>'city' as city,
    e.status
FROM public.events e 
WHERE e.status = 'published'
ORDER BY e.date 
LIMIT 5;
