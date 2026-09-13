-- ============================================================================
-- STARK TECH E-COMMERCE SEED DATA
-- File: supabase/seed.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CATEGORIES (6 Approved Business Categories)
-- ----------------------------------------------------------------------------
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
  image_url = EXCLUDED.image_url,
  item_count = EXCLUDED.item_count;

-- ----------------------------------------------------------------------------
-- 2. PRODUCTS (16 Catalog Items from products.js)
-- ----------------------------------------------------------------------------
INSERT INTO public.products (
  id, category_id, source_category_label, sub_category, name, slug, description,
  price, original_price, price_display, rating, reviews_count, customizable,
  tag, stock, featured, image, images, specs, specifications, customization_fields, is_active
)
VALUES
  (
    'p1',
    'c1000000-0000-0000-0000-000000000006',
    '3D Printing Services',
    'Lamps & Lighting',
    'Architectural Lithophane Ambient Lamp',
    'architectural-lithophane-ambient-lamp',
    '3D printed photo lithophane in walnut wood housing with warm touch dimmer lighting.',
    1299.00, 1599.00, 'Starting from ₹1,299', 4.9, 42, true, 'Bestseller', 15, true,
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop", "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["0.12mm SLA Print", "3000K Warm LED", "Natural Walnut Base"]'::jsonb,
    '[{"label": "Print Precision", "value": "0.12mm SLA Layer Height"}, {"label": "Light Source", "value": "3000K Warm LED Touch Dimmer"}, {"label": "Housing Material", "value": "Natural Walnut Wood Base"}, {"label": "Power Input", "value": "USB-C 5V / 2A"}]'::jsonb,
    '[{"id": "photo_upload", "label": "Upload Custom Photo for Lithophane", "type": "upload", "required": true}, {"id": "engraving_text", "label": "Custom Wooden Base Engraving Text", "type": "text", "placeholder": "e.g. Happy Anniversary 2026", "required": false}]'::jsonb,
    true
  ),
  (
    'p2',
    'c1000000-0000-0000-0000-000000000003',
    'Laser Engraving Services',
    'Name Plates',
    'Custom Precision Acrylic Nameplate',
    'custom-precision-acrylic-nameplate',
    'Dual-tone executive nameplate with laser-engraved custom typography.',
    499.00, 699.00, 'Starting from ₹499', 4.8, 29, true, 'Personalized', 25, false,
    'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Matte Acrylic & Oak", "Laser Engraved", "Desk Legs Included"]'::jsonb,
    '[{"label": "Material", "value": "Dual-tone Acrylic & Solid Oak"}, {"label": "Technology", "value": "Laser Engraving & CNC Edge Polish"}, {"label": "Dimensions", "value": "250mm x 75mm x 12mm"}, {"label": "Mounting", "value": "Brass Desk Legs Included"}]'::jsonb,
    '[{"id": "name_line1", "label": "Primary Name / Designation", "type": "text", "placeholder": "e.g. Dr. Alex Mercer", "required": true}, {"id": "title_line2", "label": "Sub-Title / Department", "type": "text", "placeholder": "e.g. Chief Technical Officer", "required": false}]'::jsonb,
    true
  ),
  (
    'p3',
    'c1000000-0000-0000-0000-000000000006',
    '3D Printing Services',
    'Porsche Models',
    'Porsche 911 GT3 Scale Model',
    'porsche-911-gt3-scale-model',
    'High-resolution SLA resin 1:24 Porsche display model with hand-polished finish.',
    2499.00, 2999.00, 'Starting from ₹2,499', 5.0, 64, true, 'Collector''s Pick', 8, true,
    'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["1:24 Scale SLA Resin", "Satin Slate Gray", "Weighted Pedestal"]'::jsonb,
    '[{"label": "Scale", "value": "1:24 Precision Collector Scale"}, {"label": "Material", "value": "High-density Tough SLA Resin"}, {"label": "Finish", "value": "Hand-sanded Satin Finish"}, {"label": "Display Pedestal", "value": "Weighted Acrylic Base"}]'::jsonb,
    '[{"id": "plate_text", "label": "Custom License Plate Inscription", "type": "text", "placeholder": "e.g. STARK-911", "required": false}]'::jsonb,
    true
  ),
  (
    'p4',
    'c1000000-0000-0000-0000-000000000006',
    '3D Printing Services',
    'Customized Photo Frames',
    'Custom Memory Frame Lithophane',
    'custom-memory-frame-lithophane',
    'Turn family or pet photos into 3D light-translucent memory frames.',
    899.00, 1099.00, 'Starting from ₹899', 4.9, 38, true, 'Personalized', 20, false,
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Nordic Oak Frame", "USB-C Powered", "Translucent PETG"]'::jsonb,
    '[{"label": "Frame Material", "value": "Nordic Solid Oak Frame"}, {"label": "Print Medium", "value": "Light Translucent Polymer PETG"}, {"label": "Lighting", "value": "Warm Backlit LED Panel"}, {"label": "Power", "value": "USB-C Cable Included"}]'::jsonb,
    '[{"id": "photo_upload", "label": "High Resolution Photo Upload", "type": "upload", "required": true}]'::jsonb,
    true
  ),
  (
    'p5',
    'c1000000-0000-0000-0000-000000000003',
    'Laser Engraving Services',
    'Keychains',
    'Minimalist Custom Monogram Keychains (Pack of 3)',
    'minimalist-custom-monogram-keychains',
    'Personalized architectural typography keychains in eco-friendly matte PLA.',
    349.00, NULL, 'Starting from ₹349', 4.7, 88, true, 'Quick Gift', 50, false,
    'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Matte Eco PLA", "Stainless Steel Ring", "Custom Initials"]'::jsonb,
    '[{"label": "Pack Quantity", "value": "3 Matching Keychains"}, {"label": "Material", "value": "Bio-degradable Matte Eco PLA"}, {"label": "Hardware", "value": "316L Stainless Steel Split Ring"}]'::jsonb,
    '[{"id": "initials", "label": "Custom Initials / Monogram (up to 3 letters)", "type": "text", "placeholder": "e.g. STK", "required": true}]'::jsonb,
    true
  ),
  (
    'p6',
    'c1000000-0000-0000-0000-000000000004',
    'Automation Works',
    'ESP32 Projects',
    'ESP32 WiFi Smart Relay Pro Kit',
    'esp32-wifi-smart-relay-pro-kit',
    'Complete home automation starter project controlling 4 AC appliances via mobile app.',
    3999.00, 4500.00, 'Starting from ₹3,999', 4.9, 51, true, 'Engineering Choice', 12, true,
    'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["ESP32-WROOM MCU", "Optocoupler Isolated", "Includes App Source Code"]'::jsonb,
    '[{"label": "Microcontroller", "value": "ESP32-WROOM-32D Dual-Core"}, {"label": "Relay Channels", "value": "4-Channel Optocoupler Isolated Relays"}, {"label": "Load Capacity", "value": "10A @ 250V AC per channel"}, {"label": "Firmware Included", "value": "Arduino C++ & React Native App Code"}]'::jsonb,
    '[{"id": "app_theme", "label": "App Brand Customization Name", "type": "text", "placeholder": "e.g. MySmartHome App", "required": false}]'::jsonb,
    true
  ),
  (
    'p7',
    'c1000000-0000-0000-0000-000000000004',
    'Automation Works',
    'Arduino Projects',
    'Arduino Smart Irrigation System',
    'arduino-smart-irrigation-system',
    'Automated plant moisture monitor with water pump and OLED display.',
    2899.00, NULL, 'Starting from ₹2,899', 4.8, 34, false, 'DIY Kit', 18, false,
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Arduino Nano V3", "Capacitive Sensor", "0.96 OLED Display"]'::jsonb,
    '[{"label": "Controller Board", "value": "Arduino Nano V3 (ATmega328P)"}, {"label": "Sensor Type", "value": "Corrosion-resistant Capacitive Soil Sensor"}, {"label": "Actuator", "value": "Mini 5V Submersible Water Pump & Tubing"}, {"label": "Display", "value": "0.96-inch Monochrome I2C OLED"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p8',
    'c1000000-0000-0000-0000-000000000007',
    'Prototype / Project Development & Training',
    'Raspberry Pi Projects',
    'Raspberry Pi 4 IoT Gateway Kit',
    'raspberry-pi-4-iot-gateway-kit',
    'Pre-configured Raspberry Pi 4 (4GB) with Zigbee coordinator and 3D enclosure.',
    8999.00, NULL, 'Starting from ₹8,999', 5.0, 72, false, 'Complete Platform', 6, true,
    'https://images.unsplash.com/photo-1608564697071-ddf911d81370?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1608564697071-ddf911d81370?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Raspberry Pi 4 4GB", "32GB SD Class 10", "Custom Enclosure"]'::jsonb,
    '[{"label": "SBC Hardware", "value": "Raspberry Pi 4 Model B (4GB RAM)"}, {"label": "Storage", "value": "32GB Class 10 MicroSD pre-loaded with Home Assistant OS"}, {"label": "Wireless Dongle", "value": "CC2652P Zigbee 3.0 Coordinator"}, {"label": "Case", "value": "Passive Cooling Aluminum & 3D Printed Top"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p9',
    'c1000000-0000-0000-0000-000000000005',
    'Components Sourcing',
    'ESP32',
    'ESP32-WROOM-32D Board (Pack of 2)',
    'esp32-wroom-32d-board-pack-of-2',
    'Dual-core ESP32 board with WiFi & Bluetooth 4.2 BLE antenna.',
    699.00, NULL, '₹699', 4.9, 120, false, 'Essential', 40, false,
    'https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Dual-Core 240MHz", "4MB Flash", "WiFi & Bluetooth"]'::jsonb,
    '[{"label": "CPU", "value": "Xtensa 32-bit LX6 Dual-Core 240MHz"}, {"label": "Memory", "value": "520KB SRAM / 4MB SPI Flash"}, {"label": "Wireless", "value": "802.11 b/g/n WiFi & BLE 4.2"}, {"label": "USB Converter", "value": "CP2102 Micro-USB Interface"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p10',
    'c1000000-0000-0000-0000-000000000005',
    'Components Sourcing',
    'Sensors',
    'Precision Multi-Sensor Kit (16 Modules)',
    'precision-multi-sensor-kit-16-modules',
    'Collection of calibrated sensors including BME280, MPU6050, and Ultrasonic.',
    1499.00, NULL, '₹1,499', 4.8, 89, false, 'Popular', 30, false,
    'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["16 Module Boards", "Breadboard Friendly", "Organized Case"]'::jsonb,
    '[{"label": "Module Count", "value": "16 Lab Grade Sensor Modules"}, {"label": "Key Sensors", "value": "BME280 Barometric, MPU6050 Gyro, HC-SR04 Sonar"}, {"label": "Compatibility", "value": "3.3V and 5V Microcontroller Logic"}, {"label": "Packaging", "value": "Anti-static Compartment Carrying Case"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p11',
    'c1000000-0000-0000-0000-000000000005',
    'Components Sourcing',
    'Arduino',
    'Arduino UNO R4 WiFi Microcontroller',
    'arduino-uno-r4-wifi-microcontroller',
    '32-bit ARM Cortex-M4 microcontroller board with onboard LED matrix.',
    1899.00, NULL, '₹1,899', 4.9, 45, false, 'Official Hardware', 15, false,
    'https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["RA4M1 32-bit ARM", "12x8 LED Matrix", "USB-C Port"]'::jsonb,
    '[{"label": "MCU", "value": "Renesas RA4M1 32-bit ARM Cortex-M4"}, {"label": "WiFi/BLE", "value": "ESP32-S3-MINI Co-processor"}, {"label": "Display", "value": "12x8 Red LED Matrix Onboard"}, {"label": "Connector", "value": "USB-C & Qwiic I2C Connector"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p12',
    'c1000000-0000-0000-0000-000000000006',
    '3D Printing Services',
    'Decorative Objects',
    'Parametric Desk Sculpture',
    'parametric-desk-sculpture',
    'Mathematical 3D printed desk sculpture customized with personal initials.',
    3499.00, NULL, 'Starting from ₹3,499', 5.0, 19, true, 'Luxury Accent', 5, true,
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Bio-ceramic Matte PLA", "Weighted Base", "Custom Geometry"]'::jsonb,
    '[{"label": "Material", "value": "Bio-ceramic Matte Composite PLA"}, {"label": "Manufacturing", "value": "18-Hour Parametric FDM Print"}, {"label": "Base", "value": "Weighted Solid Stainless Core"}]'::jsonb,
    '[{"id": "monogram", "label": "Personal Initials to Integrate into Geometry", "type": "text", "placeholder": "e.g. ST", "required": true}]'::jsonb,
    true
  ),
  (
    'p13',
    'c1000000-0000-0000-0000-000000000004',
    'Automation Works',
    'Controllers',
    'Smart Touch WiFi Wall Switch Controller Node',
    'smart-touch-wifi-wall-switch-node',
    'Retrofit touch switch controller fitting standard switchboards with MQTT and app control.',
    1799.00, 2199.00, 'Starting from ₹1,799', 4.8, 16, false, 'Smart Home', 22, false,
    'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Modular Retrofit Fit", "Capacitive Touch Glass", "Overload Protection"]'::jsonb,
    '[{"label": "Form Factor", "value": "Standard Modular Wall Switchboard Retrofit"}, {"label": "Wireless Protocol", "value": "2.4GHz WiFi 802.11b/g/n"}, {"label": "Touch Surface", "value": "Scratch-resistant Toughened Glass"}, {"label": "Safety", "value": "Surge & Overload Circuit Protection"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p14',
    'c1000000-0000-0000-0000-000000000003',
    'Laser Engraving Services',
    'Customized Gifts',
    'Custom Engraved Desk Charging Station & Dock',
    'custom-engraved-desk-organizer-station',
    'Architectural 3D printed smartphone and smartwatch docking stand with personalized laser nameplate.',
    1199.00, NULL, 'Starting from ₹1,199', 4.7, 22, true, 'Personalized', 14, false,
    'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Dual Device Docking", "Hidden Cable Routing", "Laser Nameplate"]'::jsonb,
    '[{"label": "Compatibility", "value": "Universal Phone & Smartwatch Cable Routing"}, {"label": "Material", "value": "Matte Slate Polycarbonate & Oak Base"}, {"label": "Cable Management", "value": "Concealed Internal Channeling"}]'::jsonb,
    '[{"id": "dock_name", "label": "Name or Monogram for Front Plate", "type": "text", "placeholder": "e.g. Alex M.", "required": true}]'::jsonb,
    true
  ),
  (
    'p15',
    'c1000000-0000-0000-0000-000000000004',
    'Automation Works',
    'Lighting',
    'Smart Ambient RGB Light Strip Controller',
    'smart-ambient-rgb-lighting-controller',
    'ESP8266-powered WLED addressable LED strip driver with web controls and music reactivity.',
    1399.00, NULL, '₹1,399', 4.9, 31, false, 'Ambient Light', 19, false,
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["WS2812B & SK6812 Support", "Pre-flashed WLED", "5V-12V Power In"]'::jsonb,
    '[{"label": "Firmware", "value": "Pre-flashed Open-Source WLED OS"}, {"label": "Supported LED Types", "value": "WS2812B, WS2811, SK6812 RGBW"}, {"label": "Input Voltage", "value": "5V - 12V DC High Current Terminal"}]'::jsonb,
    '[]'::jsonb,
    true
  ),
  (
    'p16',
    'c1000000-0000-0000-0000-000000000005',
    'Components Sourcing',
    'Power Modules',
    'Breadboard Dual Output Power Supply Module (5V / 3.3V)',
    'breadboard-power-supply-module-5v-3v3',
    'Pluggable breadboard power regulator module with USB and Barrel Jack input.',
    249.00, NULL, '₹249', 4.8, 60, false, 'Lab Essential', 60, false,
    'https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop',
    '["https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop"]'::jsonb,
    '["Dual Rail 3.3V / 5V", "USB-A Output Port", "Max 700mA Output"]'::jsonb,
    '[{"label": "Input Voltage", "value": "6.5V - 12V DC Barrel Jack or USB 5V"}, {"label": "Output Voltage", "value": "3.3V and 5V Dual Switchable Rails"}, {"label": "Max Current", "value": "<700mA Thermal Protected"}]'::jsonb,
    '[]'::jsonb,
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price = EXCLUDED.price,
  stock = EXCLUDED.stock;

-- ----------------------------------------------------------------------------
-- 3. PRODUCT VARIANTS
-- ----------------------------------------------------------------------------
INSERT INTO public.product_variants (product_id, variant_group, options)
VALUES
  ('p1', 'Base Material', '["Natural Walnut", "Nordic Birch", "Matte Black Oak"]'::jsonb),
  ('p2', 'Accent Color', '["Brushed Gold", "Matte Silver", "Rose Gold"]'::jsonb),
  ('p3', 'Paint Finish', '["Satin Slate Gray", "Chalk White", "Guards Red", "Racing Yellow"]'::jsonb),
  ('p4', 'Frame Size', '["5x7 Inches", "8x10 Inches"]'::jsonb),
  ('p6', 'Relay Channel Count', '["4-Channel", "8-Channel (+₹1,200)"]'::jsonb),
  ('p13', 'Gang Count', '["2-Gang Touch", "4-Gang Touch (+₹600)"]'::jsonb);
