export const engineeringProjects = [
  {
    id: "proj-1",
    title: "ESP32 WiFi Smart Home Automation Hub",
    category: "Home Automation",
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
    category: "Bluetooth & Robotics",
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
    category: "IoT Security & Sensors",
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
    category: "Security & Embedded Systems",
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
    id: "pillar-prints",
    title: "3D Printed Home Decor & Customized Gifts",
    tagline: "Tailored Physical Creations",
    image: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?q=80&w=1000&auto=format&fit=crop",
    description: "From glowing personalized lithophane lamps to high-precision Porsche models and custom acrylic nameplates. Upload your images or 3D ideas and we engineer them to perfection.",
    features: [
      "Custom Lithophanes & Photo Frames",
      "Porsche & Automotive Scale Models",
      "Executive Name Plates & Keychains",
      "Custom Image & CAD File Uploads"
    ],
    actionText: "Explore Custom Prints"
  },
  {
    id: "pillar-engineering",
    title: "Engineering Projects & IoT Solutions",
    tagline: "From Concept to Embedded Hardware",
    image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop",
    description: "Hardware & software engineering solutions for home automation, IoT, embedded systems, mini projects, and final year engineering student projects.",
    features: [
      "Home Automation (WiFi, Bluetooth, App)",
      "Arduino, ESP32 & Raspberry Pi Projects",
      "College Mini & Final Year Engineering Projects",
      "Custom PCB Design & Firmware Programming"
    ],
    actionText: "Request Engineering Build"
  },
  {
    id: "pillar-components",
    title: "Electronics Components Store",
    tagline: "High Grade Hardware for Creators",
    image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=1000&auto=format&fit=crop",
    description: "Verified, laboratory-tested electronic components, development boards, sensors, and modules dispatched directly from our workshop.",
    features: [
      "Sensors & Environmental Modules",
      "Arduino & ESP32 Microcontrollers",
      "Relays, Motor Drivers & Power Supply Modules",
      "Same-Day Dispatch & Technical Support"
    ],
    actionText: "Shop Components"
  }
];
