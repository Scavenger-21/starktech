-- ============================================================================
-- Migration: 20260913000006_update_categories.sql
-- Description: Update product categories to the approved category structure
-- ============================================================================

-- 1. Insert or update the new categories in public.categories
INSERT INTO public.categories (id, slug, name, tagline, description, image_url, item_count, is_active)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'custom-drones-building-and-training', 'Custom Drones Building and Training', 'Custom UAV & Drone Engineering', 'Drone assembly, custom UAV builds, flight controller configuration, and pilot training workshops.', 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?q=80&w=1000&auto=format&fit=crop', 0, true),
  ('c1000000-0000-0000-0000-000000000002', 'satellite-ground-station-setup', 'Satellite Ground Station Setup', 'SDR & Telemetry Systems', 'SDR antennas, satellite tracking rotators, weather satellite telemetry & ground station builds.', 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?q=80&w=1000&auto=format&fit=crop', 0, true),
  ('c1000000-0000-0000-0000-000000000003', 'laser-engraving-services', 'Laser Engraving Services', 'Precision Marking & Cut Services', 'High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, and metal.', 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop', 3, true),
  ('c1000000-0000-0000-0000-000000000004', 'automation-works', 'Automation Works', 'Smart Control & Industrial Systems', 'Smart home controllers, industrial IoT automation, PLC relays, and sensor-driven hardware systems.', 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop', 4, true),
  ('c1000000-0000-0000-0000-000000000005', 'components-sourcing', 'Components Sourcing', 'Sensors, Boards & Hard-to-Find ICs', 'Microcontrollers, sensors, ICs, PCBs, electronic modules, and hard-to-find hardware sourcing.', 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop', 4, true),
  ('c1000000-0000-0000-0000-000000000006', '3d-printing-services', '3D Printing Services', 'Rapid Prototyping & SLA/FDM Prints', 'High-resolution FDM and SLA resin 3D printing, custom enclosures, lithophanes, and prototypes.', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop', 4, true),
  ('c1000000-0000-0000-0000-000000000007', 'prototype-project-development-and-training', 'Prototype / Project Development & Training', 'Academic & Industry Prototypes', 'Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.', 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop', 1, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url;

-- 2. Safely reassign product category IDs from legacy categories to new category IDs
UPDATE public.products SET category_id = 'c1000000-0000-0000-0000-000000000006', source_category_label = '3D Printing Services' WHERE slug IN ('architectural-lithophane-ambient-lamp', 'porsche-911-gt3-scale-model', 'custom-memory-frame-lithophane', 'parametric-desk-sculpture');
UPDATE public.products SET category_id = 'c1000000-0000-0000-0000-000000000003', source_category_label = 'Laser Engraving Services' WHERE slug IN ('custom-precision-acrylic-nameplate', 'minimalist-custom-monogram-keychains', 'custom-engraved-desk-organizer-station');
UPDATE public.products SET category_id = 'c1000000-0000-0000-0000-000000000004', source_category_label = 'Automation Works' WHERE slug IN ('esp32-wifi-smart-relay-pro-kit', 'arduino-smart-irrigation-system', 'smart-touch-wifi-wall-switch-node', 'smart-ambient-rgb-lighting-controller');
UPDATE public.products SET category_id = 'c1000000-0000-0000-0000-000000000007', source_category_label = 'Prototype / Project Development & Training' WHERE slug = 'raspberry-pi-4-iot-gateway-kit';
UPDATE public.products SET category_id = 'c1000000-0000-0000-0000-000000000005', source_category_label = 'Components Sourcing' WHERE slug IN ('esp32-wroom-32d-board-pack-of-2', 'precision-multi-sensor-kit-16-modules', 'arduino-uno-r4-wifi-microcontroller', 'breadboard-power-supply-module-5v-3v3');
