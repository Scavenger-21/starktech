export const engineeringProjects = [
  {
    id: "proj-1",
    title: "ESP32 WiFi Smart Home Automation Hub",
    category: "Automation Works",
    level: "Final Year / Commercial",
    techStack: ["ESP32", "MQTT", "React Native", "Relay Matrix", "PCB Design"],
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop",
    shortDescription: "Complete cloud-connected home controller capable of switching 8 heavy AC loads with energy monitoring and web dashboard.",
    deliverables: ["Custom Printed Circuit Board (PCB)", "Source Code & Mobile App", "3D Printed Enclosure", "Complete Circuit Schematic"],
    highlights: ["Over-The-Air (OTA) firmware updates", "Voice control via Google Assistant & Alexa", "Sub-100ms switching response"]
  },
  {
    id: "proj-2",
    title: "Autonomous Bluetooth Obstacle Robot",
    category: "Automation Works",
    level: "College Mini Project",
    techStack: ["Arduino Uno", "HC-05 Bluetooth", "L298N Motor Driver", "Ultrasonic"],
    image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?q=80&w=1000&auto=format&fit=crop",
    shortDescription: "Dual-mode robotic vehicle controllable via custom smartphone application or autonomous collision avoidance mode.",
    deliverables: ["Assembled Chassis & Motors", "Arduino Sketch Code", "Android App (APK)", "Wiring Blueprint"],
    highlights: ["Bluetooth 4.0 low latency", "Precision sonar mapping", "Custom 3D printed wheel hubs"]
  },
  {
    id: "proj-3",
    title: "IoT Smart Agriculture & Irrigation System",
    category: "Components Sourcing",
    level: "Final Year Project",
    techStack: ["Raspberry Pi", "ESP8266 NodeMCU", "Blynk Cloud", "Soil Sensors"],
    image: "https://images.unsplash.com/photo-1586771107445-d3ca888129ff?q=80&w=1000&auto=format&fit=crop",
    shortDescription: "Precision farming station analyzing real-time soil moisture, ambient humidity, temperature and triggering drip irrigation pumps automatically.",
    deliverables: ["Full Working Hardware Prototype", "Project Report & Synopsis", "Circuit Diagrams", "Sensor Calibration Code"],
    highlights: ["Solar battery power management", "Live moisture push notifications", "Water usage analytics dashboard"]
  },
  {
    id: "proj-4",
    title: "Biometric & RFID Smart Door Access Control",
    category: "Automation Works",
    level: "Embedded Systems",
    techStack: ["ESP32-CAM", "RC522 RFID", "Fingerprint Sensor", "Solenoid Lock"],
    image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?q=80&w=1000&auto=format&fit=crop",
    shortDescription: "Multi-factor authentication door lock featuring face recognition snapshot, RFID keyfobs, and remote smartphone unlock.",
    deliverables: ["Complete Hardware Lock Module", "Embedded C++ Source Code", "Web Interface Code", "User Manual"],
    highlights: ["ESP32-CAM photo capture on unauthorized entry", "Encrypted RFID tokens", "Backup PIN keypad"]
  }
];

export const servicePillars = [
  {
    id: "pillar-drones",
    title: "Custom Drones Building and Training",
    tagline: "Custom UAV & Flight Engineering",
    image: "https://images.unsplash.com/photo-1527977966376-1c8408f9f108?q=80&w=1000&auto=format&fit=crop",
    description: "Drone assembly, custom UAV builds, flight controller configuration, telemetry integration, and hands-on pilot training workshops.",
    features: [
      "Custom FPV & Autonomous Drone Builds",
      "Flight Controller Tuning & Telemetry",
      "Payload & Camera Stabilization Mounts",
      "Hands-On Drone Pilot & Build Training"
    ],
    actionText: "Explore Custom Drones"
  },
  {
    id: "pillar-satellite",
    title: "Satellite Ground Station Setup",
    tagline: "SDR & Space Telemetry Systems",
    image: "https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?q=80&w=1000&auto=format&fit=crop",
    description: "SDR antenna arrays, satellite tracking rotators, weather satellite telemetry decoders, and full orbital ground station builds.",
    features: [
      "NOAA & Meteor Weather Satellite Decoders",
      "SDR Antenna Array & LNA Signal Conditioning",
      "Dual-Axis Azimuth/Elevation Rotator Control",
      "Space Telemetry Data Processing Workstations"
    ],
    actionText: "Explore Ground Stations"
  },
  {
    id: "pillar-engraving",
    title: "Laser Engraving Services",
    tagline: "Precision Marking & Laser Cutting",
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop",
    description: "High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, glass, and industrial hardware.",
    features: [
      "Custom Laser Engraved Acrylic Nameplates",
      "Personalized Wooden Base Monograms & Gifts",
      "Industrial Asset Tags & Serial Number Plates",
      "High Precision Vector Laser Cutting"
    ],
    actionText: "Explore Laser Engraving"
  },
  {
    id: "pillar-automation",
    title: "Automation Works",
    tagline: "Smart Home & Industrial IoT Control",
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop",
    description: "Hardware and software automation solutions for smart homes, industrial IoT controllers, PLC relays, and environmental monitoring.",
    features: [
      "WiFi, Bluetooth & Zigbee Smart Switches",
      "Industrial Relay & Sensor Controller Nodes",
      "MQTT Cloud & Mobile App Control Dashboards",
      "Energy Monitoring & Automated Logic Systems"
    ],
    actionText: "Explore Automation Works"
  },
  {
    id: "pillar-sourcing",
    title: "Components Sourcing",
    tagline: "Hard-to-Find ICs, Sensors & Boards",
    image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop",
    description: "Verified, laboratory-tested electronic components, microcontrollers, sensors, PCBs, and hard-to-find hardware sourcing.",
    features: [
      "Sensors & Environmental Modules",
      "Arduino, ESP32 & Raspberry Pi Boards",
      "Power Regulators, Relays & Motor Drivers",
      "Hard-to-Find IC Sourcing & PCB Components"
    ],
    actionText: "Shop Components"
  },
  {
    id: "pillar-3d",
    title: "3D Printing Services",
    tagline: "High-Resolution SLA Resin & FDM Prints",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop",
    description: "High-resolution FDM and SLA resin 3D printing for photo lithophanes, scale display models, custom enclosures, and prototypes.",
    features: [
      "Custom Photo Lithophane Lamps & Frames",
      "Porsche & Automotive Collector Scale Models",
      "Custom Electronic Enclosures & Brackets",
      "High-Precision SLA Resin & FDM Printing"
    ],
    actionText: "Explore 3D Printing"
  },
  {
    id: "pillar-prototype",
    title: "Prototype / Project Development & Training",
    tagline: "R&D Prototype Engineering & Technical Training",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop",
    description: "Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.",
    features: [
      "Full Prototype R&D Build Services",
      "Final-Year Academic & Capstone Projects",
      "Custom Firmware & PCB Design Consulting",
      "Hands-On Embedded Systems & IoT Workshops"
    ],
    actionText: "Request Prototype Build"
  }
];
