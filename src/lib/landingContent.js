import { supabase } from './supabase';

export const DEFAULT_LANDING_IMAGE = '/images/tree_lamp.png';

export const DEFAULT_HERO_IMAGES = [
  {
    id: 'default-keychain',
    slot_key: 'keychain',
    title: 'Custom Engraved Wooden Keychain',
    alt_text: 'Custom Engraved Wooden Keychain',
    image_url: '/images/keychain.png',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'default-treeLamp',
    slot_key: 'treeLamp',
    title: 'Lithophane Tree Lamp',
    alt_text: 'Lithophane Tree Lamp',
    image_url: '/images/tree_lamp.png',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'default-coupleFrame',
    slot_key: 'coupleFrame',
    title: 'Couple Lithophane Photo Frame',
    alt_text: 'Couple Lithophane Photo Frame',
    image_url: '/images/couple_frame.png',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'default-porscheModel',
    slot_key: 'porscheModel',
    title: 'Porsche 911 GT3 RS Model',
    alt_text: 'Porsche 911 GT3 RS Model',
    image_url: '/images/porsche_model.png',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'default-esp32Board',
    slot_key: 'esp32Board',
    title: 'ESP32 Microcontroller Board',
    alt_text: 'ESP32 Microcontroller Board',
    image_url: '/images/esp32_board.png',
    display_order: 5,
    is_active: true,
  },
  {
    id: 'default-arduinoRobot',
    slot_key: 'arduinoRobot',
    title: 'Autonomous Arduino Robot',
    alt_text: 'Autonomous Arduino Robot',
    image_url: '/images/arduino_robot.png',
    display_order: 6,
    is_active: true,
  },
];

export const DEFAULT_CORE_SERVICES = [
  {
    id: 'svc-1',
    slug: 'custom-drones-building-and-training',
    title: 'Custom Drones Building and Training',
    description: 'Drone assembly, custom UAV builds, flight controller configuration, and pilot training workshops.',
    image_url: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?q=80&w=1000&auto=format&fit=crop',
    icon: 'Plane',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'svc-2',
    slug: 'satellite-ground-station-setup',
    title: 'Satellite Ground Station Setup',
    description: 'SDR antennas, satellite tracking rotators, weather satellite telemetry & ground station builds.',
    image_url: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?q=80&w=1000&auto=format&fit=crop',
    icon: 'Radio',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'svc-3',
    slug: 'laser-engraving-services',
    title: 'Laser Engraving Services',
    description: 'High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, and metal.',
    image_url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop',
    icon: 'Sparkles',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'svc-4',
    slug: 'automation-works',
    title: 'Automation Works',
    description: 'Smart home controllers, industrial IoT automation, PLC relays, and sensor-driven hardware systems.',
    image_url: 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop',
    icon: 'Cpu',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'svc-5',
    slug: 'components-sourcing',
    title: 'Components Sourcing',
    description: 'Microcontrollers, sensors, ICs, PCBs, electronic modules, and hard-to-find hardware sourcing.',
    image_url: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop',
    icon: 'CircuitBoard',
    display_order: 5,
    is_active: true,
  },
  {
    id: 'svc-6',
    slug: '3d-printing-services',
    title: '3D Printing Services',
    description: 'High-resolution FDM and SLA resin 3D printing, custom enclosures, lithophanes, and prototypes.',
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop',
    icon: 'Box',
    display_order: 6,
    is_active: true,
  },
  {
    id: 'svc-7',
    slug: 'prototype-project-development-and-training',
    title: 'Prototype / Project Development & Training',
    description: 'Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.',
    image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop',
    icon: 'Wrench',
    display_order: 7,
    is_active: true,
  },
];

export async function getHeroImages() {
  try {
    const { data, error } = await supabase
      .from('hero_images')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) {
      return DEFAULT_HERO_IMAGES;
    }

    return data.map((row) => ({
      ...row,
      image_url: row.image_url || DEFAULT_LANDING_IMAGE,
      alt_text: row.alt_text || row.title || 'STARX LABS showcase',
    }));
  } catch {
    return DEFAULT_HERO_IMAGES;
  }
}

export async function getCoreServices() {
  try {
    const { data, error } = await supabase
      .from('core_services')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) {
      return DEFAULT_CORE_SERVICES;
    }

    return data.map((row) => ({
      ...row,
      image_url: row.image_url || DEFAULT_LANDING_IMAGE,
      icon: row.icon || 'Sparkles',
    }));
  } catch {
    return DEFAULT_CORE_SERVICES;
  }
}
