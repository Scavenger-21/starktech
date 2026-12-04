-- ============================================================================
-- Migration: 20261204000001_landing_page_edits.sql
-- Description: Independent Landing Page Hero Images & Core Services tables
--              with RLS policies and initial seed data matching existing UI.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. HERO IMAGES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hero_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_key TEXT UNIQUE,
  title TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS hero_images_order_idx ON public.hero_images(display_order, created_at);

ALTER TABLE public.hero_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active hero images" ON public.hero_images;
CREATE POLICY "Public read active hero images"
  ON public.hero_images FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage hero images" ON public.hero_images;
CREATE POLICY "Admins manage hero images"
  ON public.hero_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.hero_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hero_images TO authenticated;

INSERT INTO public.hero_images (slot_key, title, alt_text, image_url, display_order, is_active)
VALUES
  ('keychain', 'Custom Engraved Wooden Keychain', 'Custom Engraved Wooden Keychain', '/images/keychain.png', 1, true),
  ('treeLamp', 'Lithophane Tree Lamp', 'Lithophane Tree Lamp', '/images/tree_lamp.png', 2, true),
  ('coupleFrame', 'Couple Lithophane Photo Frame', 'Couple Lithophane Photo Frame', '/images/couple_frame.png', 3, true),
  ('porscheModel', 'Porsche 911 GT3 RS Model', 'Porsche 911 GT3 RS Model', '/images/porsche_model.png', 4, true),
  ('esp32Board', 'ESP32 Microcontroller Board', 'ESP32 Microcontroller Board', '/images/esp32_board.png', 5, true),
  ('arduinoRobot', 'Autonomous Arduino Robot', 'Autonomous Arduino Robot', '/images/arduino_robot.png', 6, true)
ON CONFLICT (slot_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. INDEPENDENT CORE SERVICES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.core_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'Sparkles',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS core_services_order_idx ON public.core_services(display_order, created_at);

ALTER TABLE public.core_services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active core services" ON public.core_services;
CREATE POLICY "Public read active core services"
  ON public.core_services FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage core services" ON public.core_services;
CREATE POLICY "Admins manage core services"
  ON public.core_services FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.core_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.core_services TO authenticated;

INSERT INTO public.core_services (slug, title, description, image_url, icon, display_order, is_active)
VALUES
  ('custom-drones-building-and-training', 'Custom Drones Building and Training', 'Drone assembly, custom UAV builds, flight controller configuration, and pilot training workshops.', 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?q=80&w=1000&auto=format&fit=crop', 'Plane', 1, true),
  ('satellite-ground-station-setup', 'Satellite Ground Station Setup', 'SDR antennas, satellite tracking rotators, weather satellite telemetry & ground station builds.', 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?q=80&w=1000&auto=format&fit=crop', 'Radio', 2, true),
  ('laser-engraving-services', 'Laser Engraving Services', 'High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, and metal.', 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop', 'Sparkles', 3, true),
  ('automation-works', 'Automation Works', 'Smart home controllers, industrial IoT automation, PLC relays, and sensor-driven hardware systems.', 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop', 'Cpu', 4, true),
  ('components-sourcing', 'Components Sourcing', 'Microcontrollers, sensors, ICs, PCBs, electronic modules, and hard-to-find hardware sourcing.', 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop', 'CircuitBoard', 5, true),
  ('3d-printing-services', '3D Printing Services', 'High-resolution FDM and SLA resin 3D printing, custom enclosures, lithophanes, and prototypes.', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop', 'Box', 6, true),
  ('prototype-project-development-and-training', 'Prototype / Project Development & Training', 'Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.', 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop', 'Wrench', 7, true)
ON CONFLICT (slug) DO NOTHING;
