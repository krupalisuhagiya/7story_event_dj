-- Phase 2 Migration: Dynamic CMS, Bookings & Calendar, and Quotations

-- 1. Gallery Items
CREATE TABLE IF NOT EXISTS gallery_items (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200),
    category VARCHAR(100) NOT NULL DEFAULT 'Wedding',
    image_url TEXT NOT NULL,
    caption TEXT,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_items(category);
CREATE INDEX IF NOT EXISTS idx_gallery_active_order ON gallery_items(is_active, display_order ASC, created_at DESC);

-- 2. Video Items
CREATE TABLE IF NOT EXISTS video_items (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(100) DEFAULT 'Highlights',
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    duration VARCHAR(20),
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_videos_active_order ON video_items(is_active, display_order ASC, created_at DESC);

-- 3. Bookings & Calendar
CREATE TABLE IF NOT EXISTS bookings (
    id BIGSERIAL PRIMARY KEY,
    enquiry_id BIGINT REFERENCES enquiries(id) ON DELETE SET NULL,
    client_name VARCHAR(150) NOT NULL,
    client_phone VARCHAR(20) NOT NULL,
    client_email VARCHAR(255),
    event_title VARCHAR(200) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_date DATE NOT NULL,
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    venue_name VARCHAR(255),
    venue_address TEXT,
    status VARCHAR(50) DEFAULT 'CONFIRMED' NOT NULL,
    total_amount NUMERIC(12,2) DEFAULT 0,
    advance_paid NUMERIC(12,2) DEFAULT 0,
    balance_due NUMERIC(12,2) DEFAULT 0,
    setup_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_event_date ON bookings(event_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- 4. Quotations
CREATE TABLE IF NOT EXISTS quotations (
    id BIGSERIAL PRIMARY KEY,
    quotation_number VARCHAR(50) UNIQUE NOT NULL,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    enquiry_id BIGINT REFERENCES enquiries(id) ON DELETE SET NULL,
    client_name VARCHAR(150) NOT NULL,
    client_phone VARCHAR(20),
    client_email VARCHAR(255),
    event_type VARCHAR(100),
    event_date DATE,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12,2) DEFAULT 0,
    discount NUMERIC(12,2) DEFAULT 0,
    tax_percent NUMERIC(5,2) DEFAULT 0,
    tax_amount NUMERIC(12,2) DEFAULT 0,
    total_amount NUMERIC(12,2) DEFAULT 0,
    advance_amount NUMERIC(12,2) DEFAULT 0,
    balance_amount NUMERIC(12,2) DEFAULT 0,
    terms_conditions TEXT,
    status VARCHAR(50) DEFAULT 'DRAFT' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quotations_number ON quotations(quotation_number);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status);
CREATE INDEX IF NOT EXISTS idx_quotations_date ON quotations(event_date);

-- Seed initial gallery items if empty
INSERT INTO gallery_items (title, category, image_url, caption, display_order)
SELECT 'Royal Wedding Entry', 'Wedding', '/images/wedding.jpg', 'Grand royal entrance with cold pyro and custom DJ track', 1
WHERE NOT EXISTS (SELECT 1 FROM gallery_items LIMIT 1);

INSERT INTO gallery_items (title, category, image_url, caption, display_order)
SELECT 'Haldi Celebrations', 'Haldi', '/images/haldi.webp', 'Vibrant yellow-themed decor with energetic music', 2
WHERE NOT EXISTS (SELECT 1 FROM gallery_items WHERE id = 2);

INSERT INTO gallery_items (title, category, image_url, caption, display_order)
SELECT 'Corporate Annual Gala', 'Corporate', '/images/corporate.jpg', 'Professional line-array audio setup and ambient lighting', 3
WHERE NOT EXISTS (SELECT 1 FROM gallery_items WHERE id = 3);

INSERT INTO gallery_items (title, category, image_url, caption, display_order)
SELECT 'Carnival Theme Night', 'DJ Night', '/images/carnival.jpg', 'Full truss setup with moving beams, haze, and lasers', 4
WHERE NOT EXISTS (SELECT 1 FROM gallery_items WHERE id = 4);

-- Seed initial video items if empty
INSERT INTO video_items (title, category, video_url, duration, display_order)
SELECT 'Dulha Grand Entry Experience', 'Wedding', '/images/video/dulha entry.MP4', '2:45', 1
WHERE NOT EXISTS (SELECT 1 FROM video_items LIMIT 1);

INSERT INTO video_items (title, category, video_url, duration, display_order)
SELECT 'High-Energy DJ Night Live', 'DJ Night', '/images/video/dj.mp4', '3:10', 2
WHERE NOT EXISTS (SELECT 1 FROM video_items WHERE id = 2);

INSERT INTO video_items (title, category, video_url, duration, display_order)
SELECT 'Traditional Dayro Musical Evening', 'Dayro', '/images/video/dayro.mp4', '4:15', 3
WHERE NOT EXISTS (SELECT 1 FROM video_items WHERE id = 3);

INSERT INTO video_items (title, category, video_url, duration, display_order)
SELECT 'Carnival Festival Lighting & Sound', 'Corporate', '/images/video/carnival.mp4', '2:20', 4
WHERE NOT EXISTS (SELECT 1 FROM video_items WHERE id = 4);
