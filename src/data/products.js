import { categories, businessCategories } from './categories';

export { categories, businessCategories };

export const products = [
  {
    id: "p1",
    slug: "architectural-lithophane-ambient-lamp",
    name: "Architectural Lithophane Ambient Lamp",
    category: "3D Printing Services",
    subCategory: "Lamps & Lighting",
    categorySlug: "3d-printing-services",
    priceDisplay: "Starting from ₹1,299",
    price: 1299,
    originalPrice: 1599,
    rating: 4.9,
    reviewsCount: 42,
    customizable: true,
    tag: "Bestseller",
    stock: 15,
    featured: true,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "3D printed photo lithophane in walnut wood housing with warm touch dimmer lighting.",
    specs: ["0.12mm SLA Print", "3000K Warm LED", "Natural Walnut Base"],
    specifications: [
      { label: "Print Precision", value: "0.12mm SLA Layer Height" },
      { label: "Light Source", value: "3000K Warm LED Touch Dimmer" },
      { label: "Housing Material", value: "Natural Walnut Wood Base" },
      { label: "Power Input", value: "USB-C 5V / 2A" }
    ],
    variants: [
      { name: "Base Material", options: ["Natural Walnut", "Nordic Birch", "Matte Black Oak"] }
    ],
    customizationFields: [
      { id: "photo_upload", label: "Upload Custom Photo for Lithophane", type: "upload", required: false },
      { id: "engraving_text", label: "Custom Wooden Base Engraving Text", type: "text", placeholder: "e.g. Happy Anniversary 2026", required: false }
    ]
  },
  {
    id: "p2",
    slug: "custom-precision-acrylic-nameplate",
    name: "Custom Precision Acrylic Nameplate",
    category: "Laser Engraving Services",
    subCategory: "Name Plates",
    categorySlug: "laser-engraving-services",
    priceDisplay: "Starting from ₹499",
    price: 499,
    originalPrice: 699,
    rating: 4.8,
    reviewsCount: 29,
    customizable: true,
    tag: "Personalized",
    stock: 25,
    featured: false,
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Dual-tone executive nameplate with laser-engraved custom typography.",
    specs: ["Matte Acrylic & Oak", "Laser Engraved", "Desk Legs Included"],
    specifications: [
      { label: "Material", value: "Dual-tone Acrylic & Solid Oak" },
      { label: "Technology", value: "Laser Engraving & CNC Edge Polish" },
      { label: "Dimensions", value: "250mm x 75mm x 12mm" },
      { label: "Mounting", value: "Brass Desk Legs Included" }
    ],
    variants: [
      { name: "Accent Color", options: ["Brushed Gold", "Matte Silver", "Rose Gold"] }
    ],
    customizationFields: [
      { id: "name_line1", label: "Primary Name / Designation", type: "text", placeholder: "e.g. Dr. Alex Mercer", required: false },
      { id: "title_line2", label: "Sub-Title / Department", type: "text", placeholder: "e.g. Chief Technical Officer", required: false }
    ]
  },
  {
    id: "p3",
    slug: "porsche-911-gt3-scale-model",
    name: "Porsche 911 GT3 Scale Model",
    category: "3D Printing Services",
    subCategory: "Porsche Models",
    categorySlug: "3d-printing-services",
    priceDisplay: "Starting from ₹2,499",
    price: 2499,
    originalPrice: 2999,
    rating: 5.0,
    reviewsCount: 64,
    customizable: true,
    tag: "Collector's Pick",
    stock: 8,
    featured: true,
    image: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "High-resolution SLA resin 1:24 Porsche display model with hand-polished finish.",
    specs: ["1:24 Scale SLA Resin", "Satin Slate Gray", "Weighted Pedestal"],
    specifications: [
      { label: "Scale", value: "1:24 Precision Collector Scale" },
      { label: "Material", value: "High-density Tough SLA Resin" },
      { label: "Finish", value: "Hand-sanded Satin Finish" },
      { label: "Display Pedestal", value: "Weighted Acrylic Base" }
    ],
    variants: [
      { name: "Paint Finish", options: ["Satin Slate Gray", "Chalk White", "Guards Red", "Racing Yellow"] }
    ],
    customizationFields: [
      { id: "plate_text", label: "Custom License Plate Inscription", type: "text", placeholder: "e.g. STARK-911", required: false }
    ]
  },
  {
    id: "p4",
    slug: "custom-memory-frame-lithophane",
    name: "Custom Memory Frame Lithophane",
    category: "3D Printing Services",
    subCategory: "Customized Photo Frames",
    categorySlug: "3d-printing-services",
    priceDisplay: "Starting from ₹899",
    price: 899,
    originalPrice: 1099,
    rating: 4.9,
    reviewsCount: 38,
    customizable: true,
    tag: "Personalized",
    stock: 20,
    featured: false,
    image: "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Turn family or pet photos into 3D light-translucent memory frames.",
    specs: ["Nordic Oak Frame", "USB-C Powered", "Translucent PETG"],
    specifications: [
      { label: "Frame Material", value: "Nordic Solid Oak Frame" },
      { label: "Print Medium", value: "Light Translucent Polymer PETG" },
      { label: "Lighting", value: "Warm Backlit LED Panel" },
      { label: "Power", value: "USB-C Cable Included" }
    ],
    variants: [
      { name: "Frame Size", options: ["5x7 Inches", "8x10 Inches"] }
    ],
    customizationFields: [
      { id: "photo_upload", label: "High Resolution Photo Upload", type: "upload", required: true }
    ]
  },
  {
    id: "p5",
    slug: "minimalist-custom-monogram-keychains",
    name: "Minimalist Custom Monogram Keychains (Pack of 3)",
    category: "Laser Engraving Services",
    subCategory: "Keychains",
    categorySlug: "laser-engraving-services",
    priceDisplay: "Starting from ₹349",
    price: 349,
    rating: 4.7,
    reviewsCount: 88,
    customizable: true,
    tag: "Quick Gift",
    stock: 50,
    featured: false,
    image: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Personalized architectural typography keychains in eco-friendly matte PLA.",
    specs: ["Matte Eco PLA", "Stainless Steel Ring", "Custom Initials"],
    specifications: [
      { label: "Pack Quantity", value: "3 Matching Keychains" },
      { label: "Material", value: "Bio-degradable Matte Eco PLA" },
      { label: "Hardware", value: "316L Stainless Steel Split Ring" }
    ],
    customizationFields: [
      { id: "initials", label: "Custom Initials / Monogram (up to 3 letters)", type: "text", placeholder: "e.g. STK", required: true }
    ]
  },
  {
    id: "p6",
    slug: "esp32-wifi-smart-relay-pro-kit",
    name: "ESP32 WiFi Smart Relay Pro Kit",
    category: "Automation Works",
    subCategory: "ESP32 Projects",
    categorySlug: "automation-works",
    priceDisplay: "Starting from ₹3,999",
    price: 3999,
    originalPrice: 4500,
    rating: 4.9,
    reviewsCount: 51,
    customizable: true,
    tag: "Engineering Choice",
    stock: 12,
    featured: true,
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Complete home automation starter project controlling 4 AC appliances via mobile app.",
    specs: ["ESP32-WROOM MCU", "Optocoupler Isolated", "Includes App Source Code"],
    specifications: [
      { label: "Microcontroller", value: "ESP32-WROOM-32D Dual-Core" },
      { label: "Relay Channels", value: "4-Channel Optocoupler Isolated Relays" },
      { label: "Load Capacity", value: "10A @ 250V AC per channel" },
      { label: "Firmware Included", value: "Arduino C++ & React Native App Code" }
    ],
    variants: [
      { name: "Relay Channel Count", options: ["4-Channel", "8-Channel (+₹1,200)"] }
    ],
    customizationFields: [
      { id: "app_theme", label: "App Brand Customization Name", type: "text", placeholder: "e.g. MySmartHome App", required: false }
    ]
  },
  {
    id: "p7",
    slug: "arduino-smart-irrigation-system",
    name: "Arduino Smart Irrigation System",
    category: "Automation Works",
    subCategory: "Arduino Projects",
    categorySlug: "automation-works",
    priceDisplay: "Starting from ₹2,899",
    price: 2899,
    rating: 4.8,
    reviewsCount: 34,
    customizable: false,
    tag: "DIY Kit",
    stock: 18,
    featured: false,
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Automated plant moisture monitor with water pump and OLED display.",
    specs: ["Arduino Nano V3", "Capacitive Sensor", "0.96 OLED Display"],
    specifications: [
      { label: "Controller Board", value: "Arduino Nano V3 (ATmega328P)" },
      { label: "Sensor Type", value: "Corrosion-resistant Capacitive Soil Sensor" },
      { label: "Actuator", value: "Mini 5V Submersible Water Pump & Tubing" },
      { label: "Display", value: "0.96-inch Monochrome I2C OLED" }
    ]
  },
  {
    id: "p8",
    slug: "raspberry-pi-4-iot-gateway-kit",
    name: "Raspberry Pi 4 IoT Gateway Kit",
    category: "Prototype / Project Development & Training",
    subCategory: "Raspberry Pi Projects",
    categorySlug: "prototype-project-development-and-training",
    priceDisplay: "Starting from ₹8,999",
    price: 8999,
    rating: 5.0,
    reviewsCount: 72,
    customizable: false,
    tag: "Complete Platform",
    stock: 6,
    featured: true,
    image: "https://images.unsplash.com/photo-1608564697071-ddf911d81370?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1608564697071-ddf911d81370?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Pre-configured Raspberry Pi 4 (4GB) with Zigbee coordinator and 3D enclosure.",
    specs: ["Raspberry Pi 4 4GB", "32GB SD Class 10", "Custom Enclosure"],
    specifications: [
      { label: "SBC Hardware", value: "Raspberry Pi 4 Model B (4GB RAM)" },
      { label: "Storage", value: "32GB Class 10 MicroSD pre-loaded with Home Assistant OS" },
      { label: "Wireless Dongle", value: "CC2652P Zigbee 3.0 Coordinator" },
      { label: "Case", value: "Passive Cooling Aluminum & 3D Printed Top" }
    ]
  },
  {
    id: "p9",
    slug: "esp32-wroom-32d-board-pack-of-2",
    name: "ESP32-WROOM-32D Board (Pack of 2)",
    category: "Components Sourcing",
    subCategory: "ESP32",
    categorySlug: "components-sourcing",
    priceDisplay: "₹699",
    price: 699,
    rating: 4.9,
    reviewsCount: 120,
    customizable: false,
    tag: "Essential",
    stock: 40,
    featured: false,
    image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Dual-core ESP32 board with WiFi & Bluetooth 4.2 BLE antenna.",
    specs: ["Dual-Core 240MHz", "4MB Flash", "WiFi & Bluetooth"],
    specifications: [
      { label: "CPU", value: "Xtensa 32-bit LX6 Dual-Core 240MHz" },
      { label: "Memory", value: "520KB SRAM / 4MB SPI Flash" },
      { label: "Wireless", value: "802.11 b/g/n WiFi & BLE 4.2" },
      { label: "USB Converter", value: "CP2102 Micro-USB Interface" }
    ]
  },
  {
    id: "p10",
    slug: "precision-multi-sensor-kit-16-modules",
    name: "Precision Multi-Sensor Kit (16 Modules)",
    category: "Components Sourcing",
    subCategory: "Sensors",
    categorySlug: "components-sourcing",
    priceDisplay: "₹1,499",
    price: 1499,
    rating: 4.8,
    reviewsCount: 89,
    customizable: false,
    tag: "Popular",
    stock: 30,
    featured: false,
    image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Collection of calibrated sensors including BME280, MPU6050, and Ultrasonic.",
    specs: ["16 Module Boards", "Breadboard Friendly", "Organized Case"],
    specifications: [
      { label: "Module Count", value: "16 Lab Grade Sensor Modules" },
      { label: "Key Sensors", value: "BME280 Barometric, MPU6050 Gyro, HC-SR04 Sonar" },
      { label: "Compatibility", value: "3.3V and 5V Microcontroller Logic" },
      { label: "Packaging", value: "Anti-static Compartment Carrying Case" }
    ]
  },
  {
    id: "p11",
    slug: "arduino-uno-r4-wifi-microcontroller",
    name: "Arduino UNO R4 WiFi Microcontroller",
    category: "Components Sourcing",
    subCategory: "Arduino",
    categorySlug: "components-sourcing",
    priceDisplay: "₹1,899",
    price: 1899,
    rating: 4.9,
    reviewsCount: 45,
    customizable: false,
    tag: "Official Hardware",
    stock: 15,
    featured: false,
    image: "https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "32-bit ARM Cortex-M4 microcontroller board with onboard LED matrix.",
    specs: ["RA4M1 32-bit ARM", "12x8 LED Matrix", "USB-C Port"],
    specifications: [
      { label: "MCU", value: "Renesas RA4M1 32-bit ARM Cortex-M4" },
      { label: "WiFi/BLE", value: "ESP32-S3-MINI Co-processor" },
      { label: "Display", value: "12x8 Red LED Matrix Onboard" },
      { label: "Connector", value: "USB-C & Qwiic I2C Connector" }
    ]
  },
  {
    id: "p12",
    slug: "parametric-desk-sculpture",
    name: "Parametric Desk Sculpture",
    category: "3D Printing Services",
    subCategory: "Decorative Objects",
    categorySlug: "3d-printing-services",
    priceDisplay: "Starting from ₹3,499",
    price: 3499,
    rating: 5.0,
    reviewsCount: 19,
    customizable: true,
    tag: "Luxury Accent",
    stock: 5,
    featured: true,
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Mathematical 3D printed desk sculpture customized with personal initials.",
    specs: ["Bio-ceramic Matte PLA", "Weighted Base", "Custom Geometry"],
    specifications: [
      { label: "Material", value: "Bio-ceramic Matte Composite PLA" },
      { label: "Manufacturing", value: "18-Hour Parametric FDM Print" },
      { label: "Base", value: "Weighted Solid Stainless Core" }
    ],
    customizationFields: [
      { id: "monogram", label: "Personal Initials to Integrate into Geometry", type: "text", placeholder: "e.g. ST", required: true }
    ]
  },
  {
    id: "p13",
    slug: "smart-touch-wifi-wall-switch-node",
    name: "Smart Touch WiFi Wall Switch Controller Node",
    category: "Automation Works",
    subCategory: "Controllers",
    categorySlug: "automation-works",
    priceDisplay: "Starting from ₹1,799",
    price: 1799,
    originalPrice: 2199,
    rating: 4.8,
    reviewsCount: 16,
    customizable: false,
    tag: "Smart Home",
    stock: 22,
    featured: false,
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Retrofit touch switch controller fitting standard switchboards with MQTT and app control.",
    specs: ["Modular Retrofit Fit", "Capacitive Touch Glass", "Overload Protection"],
    specifications: [
      { label: "Form Factor", value: "Standard Modular Wall Switchboard Retrofit" },
      { label: "Wireless Protocol", value: "2.4GHz WiFi 802.11b/g/n" },
      { label: "Touch Surface", value: "Scratch-resistant Toughened Glass" },
      { label: "Safety", value: "Surge & Overload Circuit Protection" }
    ],
    variants: [
      { name: "Gang Count", options: ["2-Gang Touch", "4-Gang Touch (+₹600)"] }
    ]
  },
  {
    id: "p14",
    slug: "custom-engraved-desk-organizer-station",
    name: "Custom Engraved Desk Charging Station & Dock",
    category: "Laser Engraving Services",
    subCategory: "Customized Gifts",
    categorySlug: "laser-engraving-services",
    priceDisplay: "Starting from ₹1,199",
    price: 1199,
    rating: 4.7,
    reviewsCount: 22,
    customizable: true,
    tag: "Personalized",
    stock: 14,
    featured: false,
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Architectural 3D printed smartphone and smartwatch docking stand with personalized laser nameplate.",
    specs: ["Dual Device Docking", "Hidden Cable Routing", "Laser Nameplate"],
    specifications: [
      { label: "Compatibility", value: "Universal Phone & Smartwatch Cable Routing" },
      { label: "Material", value: "Matte Slate Polycarbonate & Oak Base" },
      { label: "Cable Management", value: "Concealed Internal Channeling" }
    ],
    customizationFields: [
      { id: "dock_name", label: "Name or Monogram for Front Plate", type: "text", placeholder: "e.g. Alex M.", required: true }
    ]
  },
  {
    id: "p15",
    slug: "smart-ambient-rgb-lighting-controller",
    name: "Smart Ambient RGB Light Strip Controller",
    category: "Automation Works",
    subCategory: "Lighting",
    categorySlug: "automation-works",
    priceDisplay: "₹1,399",
    price: 1399,
    rating: 4.9,
    reviewsCount: 31,
    customizable: false,
    tag: "Ambient Light",
    stock: 19,
    featured: false,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "ESP8266-powered WLED addressable LED strip driver with web controls and music reactivity.",
    specs: ["WS2812B & SK6812 Support", "Pre-flashed WLED", "5V-12V Power In"],
    specifications: [
      { label: "Firmware", value: "Pre-flashed Open-Source WLED OS" },
      { label: "Supported LED Types", value: "WS2812B, WS2811, SK6812 RGBW" },
      { label: "Input Voltage", value: "5V - 12V DC High Current Terminal" }
    ]
  },
  {
    id: "p16",
    slug: "breadboard-power-supply-module-5v-3v3",
    name: "Breadboard Dual Output Power Supply Module (5V / 3.3V)",
    category: "Components Sourcing",
    subCategory: "Power Modules",
    categorySlug: "components-sourcing",
    priceDisplay: "₹249",
    price: 249,
    rating: 4.8,
    reviewsCount: 60,
    customizable: false,
    tag: "Lab Essential",
    stock: 60,
    featured: false,
    image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop"
    ],
    description: "Pluggable breadboard power regulator module with USB and Barrel Jack input.",
    specs: ["Dual Rail 3.3V / 5V", "USB-A Output Port", "Max 700mA Output"],
    specifications: [
      { label: "Input Voltage", value: "6.5V - 12V DC Barrel Jack or USB 5V" },
      { label: "Output Voltage", value: "3.3V and 5V Dual Switchable Rails" },
      { label: "Max Current", value: "<700mA Thermal Protected" }
    ]
  }
];
