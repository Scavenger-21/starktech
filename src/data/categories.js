/**
 * Normalized Master Categories List
 *
 * Provides a single, data-driven source of truth for category discovery.
 * Backward compatible with existing components importing categories from products.js.
 */
export const categories = [
  {
    id: "c1",
    slug: "3d-printed-products",
    name: "Home Decor",
    categoryGroup: "3D Custom Prints",
    icon: "Sparkles",
    count: "24 items",
    description: "Lamps, Lithophanes & Sculptures",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=700&auto=format&fit=crop"
  },
  {
    id: "c2",
    slug: "customized-products",
    name: "Custom Gifts",
    categoryGroup: "3D Custom Prints",
    icon: "Gift",
    count: "36 items",
    description: "Photo Frames & Nameplates",
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=700&auto=format&fit=crop"
  },
  {
    id: "c3",
    slug: "home-automation",
    name: "IoT Projects",
    categoryGroup: "Engineering Projects",
    icon: "Cpu",
    count: "18 solutions",
    description: "Home & Industrial Automation",
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=700&auto=format&fit=crop"
  },
  {
    id: "c4",
    slug: "sensors-electronics",
    name: "Arduino",
    categoryGroup: "Electronics Store",
    icon: "CircuitBoard",
    count: "45 components",
    description: "Boards, Shields & Starter Kits",
    image: "https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=700&auto=format&fit=crop"
  },
  {
    id: "c5",
    slug: "engineering-projects",
    name: "ESP32",
    categoryGroup: "Engineering Projects",
    icon: "Wifi",
    count: "28 modules",
    description: "WiFi + BLE Microcontrollers",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=700&auto=format&fit=crop"
  },
  {
    id: "c6",
    slug: "sensors-electronics",
    name: "Electronics",
    categoryGroup: "Electronics Store",
    icon: "Zap",
    count: "120+ sensors",
    description: "Sensors, Modules & Hardware",
    image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=700&auto=format&fit=crop"
  }
];

/**
 * 5 Core Business Categories (for main category discovery view)
 */
export const businessCategories = [
  {
    id: "cat-eng",
    slug: "engineering-projects",
    name: "Engineering Projects",
    tagline: "Academic, IoT & Embedded Systems",
    description: "Ready-to-build academic, final-year, and robotics project kits with schematics and source code.",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop",
    itemCount: 18
  },
  {
    id: "cat-auto",
    slug: "home-automation",
    name: "Home Automation Systems",
    tagline: "Smart Control & Monitoring",
    description: "IoT relay modules, smart switches, ambient sensor controllers, and mobile-connected home systems.",
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop",
    itemCount: 14
  },
  {
    id: "cat-3d",
    slug: "3d-printed-products",
    name: "3D Printed Products",
    tagline: "Custom Enclosures & Precision Prints",
    description: "High-resolution SLA resin scale models, photo lithophanes, decorative desk sculptures, and enclosures.",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop",
    itemCount: 24
  },
  {
    id: "cat-custom",
    slug: "customized-products",
    name: "Customized Products",
    tagline: "Personalized Engravings & CAD Builds",
    description: "Bespoke acrylic nameplates, lithophane memory frames, engraved keychains, and custom electronics.",
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop",
    itemCount: 16
  },
  {
    id: "cat-elec",
    slug: "sensors-electronics",
    name: "Sensors, Circuit Boards & Electronics",
    tagline: "Sensors, Boards & Modules",
    description: "ESP32, Arduino, Raspberry Pi, environmental sensors, motor drivers, and PCBs.",
    image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop",
    itemCount: 45
  },
  {
    id: "cat-other",
    slug: "other-electronics",
    name: "Other Electronics",
    tagline: "Components & Accessories",
    description: "Power modules, connectors, relays, hardware prototyping components, and electronic accessories.",
    image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop",
    itemCount: 12
  }
];
