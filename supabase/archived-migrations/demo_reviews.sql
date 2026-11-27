-- ============================================================================
-- STARK TECH DEMO PRODUCT REVIEWS (TEST DATA ONLY)
-- Migration: 20260913000008_demo_reviews.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CREATE DEMO USER PROFILES FOR THE TEST REVIEWERS
-- ----------------------------------------------------------------------------
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
VALUES 
  ('d0000000-0000-4000-a000-000000000001', '00000000-0000-0000-0000-000000000000', 'aarav.mehta.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Aarav Mehta"}', NOW(), NOW(), 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-a000-000000000002', '00000000-0000-0000-0000-000000000000', 'priya.nair.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Nair"}', NOW(), NOW(), 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-a000-000000000003', '00000000-0000-0000-0000-000000000000', 'rohan.kulkarni.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rohan Kulkarni"}', NOW(), NOW(), 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-a000-000000000004', '00000000-0000-0000-0000-000000000000', 'ananya.sharma.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ananya Sharma"}', NOW(), NOW(), 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-a000-000000000005', '00000000-0000-0000-0000-000000000000', 'aditya.patil.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Aditya Patil"}', NOW(), NOW(), 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-a000-000000000006', '00000000-0000-0000-0000-000000000000', 'neha.iyer.demo@starktech.internal', '$2a$10$abcdefghijklmnopqrstuu', NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Neha Iyer"}', NOW(), NOW(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, email)
VALUES
  ('d0000000-0000-4000-a000-000000000001', 'Aarav Mehta', 'aarav.mehta.demo@starktech.internal'),
  ('d0000000-0000-4000-a000-000000000002', 'Priya Nair', 'priya.nair.demo@starktech.internal'),
  ('d0000000-0000-4000-a000-000000000003', 'Rohan Kulkarni', 'rohan.kulkarni.demo@starktech.internal'),
  ('d0000000-0000-4000-a000-000000000004', 'Ananya Sharma', 'ananya.sharma.demo@starktech.internal'),
  ('d0000000-0000-4000-a000-000000000005', 'Aditya Patil', 'aditya.patil.demo@starktech.internal'),
  ('d0000000-0000-4000-a000-000000000006', 'Neha Iyer', 'neha.iyer.demo@starktech.internal')
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

-- ----------------------------------------------------------------------------
-- 2. INSERT DEMO/TEST PRODUCT REVIEWS
-- ----------------------------------------------------------------------------
INSERT INTO public.product_reviews (
  id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, is_featured, featured_order
)
VALUES
  (
    'b0000000-0000-4000-a000-000000000001',
    'p1',
    'd0000000-0000-4000-a000-000000000001',
    5,
    '[DEMO TEST REVIEW] Exceptional print precision on the lithophane panel! The warm 3000K LED illuminates photos beautifully, and the natural walnut housing gives a premium executive feel.',
    false,
    'Aarav Mehta',
    false,
    0
  ),
  (
    'b0000000-0000-4000-a000-000000000002',
    'p6',
    'd0000000-0000-4000-a000-000000000002',
    5,
    '[DEMO TEST REVIEW] Highly reliable 4-channel relay board with complete optocoupler isolation. The included React Native source code saved our IoT firmware team weeks of development.',
    false,
    'Priya Nair',
    false,
    0
  ),
  (
    'b0000000-0000-4000-a000-000000000003',
    'p8',
    'd0000000-0000-4000-a000-000000000003',
    4,
    '[DEMO TEST REVIEW] Fantastic Home Assistant gateway bundle. The Zigbee coordinator linked effortlessly with our ambient sensors, and the aluminum enclosure handles thermal dissipation cleanly.',
    false,
    'Rohan Kulkarni',
    false,
    0
  ),
  (
    'b0000000-0000-4000-a000-000000000004',
    'p2',
    'd0000000-0000-4000-a000-000000000004',
    5,
    '[DEMO TEST REVIEW] The dual-tone acrylic engraving with solid oak base looks outstanding on my office desk. Crisp typography and smooth laser polished edges.',
    false,
    'Ananya Sharma',
    false,
    0
  ),
  (
    'b0000000-0000-4000-a000-000000000005',
    'p3',
    'd0000000-0000-4000-a000-000000000005',
    5,
    '[DEMO TEST REVIEW] High resolution SLA resin print with immaculate hand-sanded finish. The custom license plate inscription adds a touch of class for collectors.',
    false,
    'Aditya Patil',
    false,
    0
  ),
  (
    'b0000000-0000-4000-a000-000000000006',
    'p4',
    'd0000000-0000-4000-a000-000000000006',
    4,
    '[DEMO TEST REVIEW] Beautiful translucent polymer lithophane frame! The backlighting brings out fine photo contrast nicely. USB-C powered and solid oak build.',
    false,
    'Neha Iyer',
    false,
    0
  )
ON CONFLICT (product_id, user_id) DO UPDATE SET
  rating = EXCLUDED.rating,
  body = EXCLUDED.body,
  author_display_name = EXCLUDED.author_display_name;
