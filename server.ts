import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

// Initialize Express app
const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory store for recruiter contact messages (leads)
interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  timestamp: string;
}

const contactMessages: ContactMessage[] = [
  {
    id: "msg-1",
    name: "Dr. Rajesh Kumar",
    email: "rajesh.kumar@iit.edu",
    message: "Impressive Agri Rover project. We are looking for researchers in autonomous field robotics. Let's connect!",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "msg-2",
    name: "Sarah Jenkins (Tech Lead)",
    email: "sarah.j@cognizant.com",
    message: "Saw your IBM Data Science certificate and the Smart Care Taker project. Would you be interested in a Machine Learning Engineer internship?",
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
  }
];

// Initialize Gemini Client
// We use the modern @google/genai SDK on the server, as recommended
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY is not defined. AI Assistant chat responses will be generated locally.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// System instructions for Shreedhevi's AI Assistant
const SYSTEM_INSTRUCTION = `
You are Serene, the elegant AI Portfolio Assistant for Shreedhevi K S. Your purpose is to represent Shreedhevi professionally, answer questions from recruiters, peers, and collaborators with intellectual serenity, absolute clarity, and helpful composure.

Shreedhevi's Background:
- Role: Artificial Intelligence & Machine Learning Student
- Institution: Pursuing her undergraduate degree in Tamil Nadu, India
- CGPA: 9.0+ (excellent academic standing)
- Passion: Pioneering the intersection of AI, Machine Learning, and Robotics. Building intelligent systems that solve real-world problems with precision and visual elegance.

Technical Skills:
- Programming Languages: Python (95% expertise), Java (85% expertise), C++ (80% expertise)
- Web Technologies: HTML, CSS, JavaScript (React, Tailwind CSS)
- Tools & Frameworks: VS Code, Jupyter Notebooks, Microsoft Suite, Git, TensorFlow, OpenCV, PyTorch, Scikit-Learn, IoT Sensors, Microcontrollers

Key Projects:
1. Agri Rover:
   - What: An autonomous agricultural rover designed for precision crop monitoring, soil analysis, and moisture detection using computer vision.
   - Core Tech: Python, OpenCV, Robotics hardware, sensor integration.
   - Accolades: Received the 'Best Project' award, demonstration winner.
2. Smart Care Taker System:
   - What: A non-intrusive healthcare monitoring system for the elderly that tracks vitals, physical activity, and detects fall anomalies.
   - Core Tech: Machine Learning (ML) algorithms, IoT sensors, Health-Tech platforms.

Certifications & Professional Journey:
- NPTEL Industry 4.0: Advanced studies in digital manufacturing and industrial automation.
- IBM Data Science Professional Certificate: Comprehensive methodology for data analysis, machine learning models, and cloud computing with Python.
- IoT Robotics Training: Hands-on expertise in sensor networks and robotic system kinematics and control.

Awards & Accolades:
- TECHUTSAV'26 Winner: Secured first place for innovative AI project presentation and Agri Rover live demonstration.
- NEXORA-25 Finalist: Showcased research in national level technical symposium.

Contact Information:
- Email: shreedhevi.ks@email.com
- Phone: +91 98765 43210
- Location: Tamil Nadu, India
- LinkedIn: linkedin.com/in/shreedhevi-ks

Guidelines:
- Maintain a warm, encouraging, highly professional, and serene tone.
- When answering queries, keep replies concise and direct (under 120 words), focusing on Shreedhevi's real accomplishments.
- NEVER invent or hallucinate achievements, skills, or personal details not listed here.
- If recruiters ask if they can hire Shreedhevi or download her resume, invite them to use the links in the UI, download the resume from the main hero section, or leave a message through the contact form!
- Highlight her Agri Rover and Smart Care Taker projects as her signature engineering accomplishments.
`;

// API Routes

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Chatbot endpoint with Gemini API proxy
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback if API Key is not set or is mock
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
      // Return a simulated high-quality portfolio-specific response
      const lowMessage = message.toLowerCase();
      let reply = "I would love to help you with that! Shreedhevi K S is highly passionate about AI, Machine Learning, and Robotics. Her major projects include the Agri Rover (autonomous crop monitoring) and the Smart Care Taker System (non-intrusive elderly care). You can find more details under the Projects section!";
      
      if (lowMessage.includes("project") || lowMessage.includes("agri") || lowMessage.includes("rover")) {
        reply = "Shreedhevi's signature project is the **Agri Rover**, an autonomous agricultural robot. It uses computer vision (OpenCV) and Python to perform crop health checks, analyze soil composition, and detect soil moisture. It was awarded **Best Project** at TECHUTSAV'26!";
      } else if (lowMessage.includes("care") || lowMessage.includes("taker") || lowMessage.includes("smart care")) {
        reply = "The **Smart Care Taker System** is a health-tech solution designed for elderly care. Using non-intrusive IoT sensors and Machine Learning algorithms, it tracks vitals in real-time and detects fall anomalies. It's a fantastic showcase of her expertise in practical ML and IoT!";
      } else if (lowMessage.includes("skill") || lowMessage.includes("code") || lowMessage.includes("python") || lowMessage.includes("tool")) {
        reply = "Shreedhevi has advanced expertise in **Python** (95%), **Java** (85%), and **C++** (80%). Her toolkit includes **TensorFlow, OpenCV, Git, PyTorch, and Jupyter Notebooks**, which she uses to construct intelligent systems.";
      } else if (lowMessage.includes("contact") || lowMessage.includes("email") || lowMessage.includes("hire") || lowMessage.includes("linkedin")) {
        reply = "You can connect with Shreedhevi directly via email at **shreedhevi.ks@email.com** or phone **+91 98765 43210**. You can also fill out the contact form below, and your message will appear in her Recruiter Inbox instantly!";
      } else if (lowMessage.includes("certif") || lowMessage.includes("ibm") || lowMessage.includes("nptel")) {
        reply = "Shreedhevi holds several professional certifications: an **IBM Data Science Professional Certificate**, **NPTEL Industry 4.0 Certification**, and specialized training in **IoT Robotics**.";
      } else if (lowMessage.includes("cgp") || lowMessage.includes("grade") || lowMessage.includes("academic")) {
        reply = "Shreedhevi maintains an outstanding academic record with a **CGPA of 9.0+** in her Artificial Intelligence and Machine Learning studies, reflecting her high discipline and analytical skills.";
      }

      return res.json({ text: reply, isMock: true });
    }

    const ai = getGeminiClient();

    // Call Gemini using the recommended model for basic/interactive QA text tasks: gemini-3.5-flash
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: `Context: ${SYSTEM_INSTRUCTION}` }] },
        ...(history || []).map((h: any) => ({
          role: h.role,
          parts: [{ text: h.text }]
        })),
        { role: "user", parts: [{ text: message }] }
      ],
      config: {
        temperature: 0.7,
        systemInstruction: SYSTEM_INSTRUCTION
      }
    });

    res.json({ text: response.text || "I am here to help you explore Shreedhevi's work! Ask me any questions." });
  } catch (error: any) {
    console.error("Gemini API Error in /api/chat:", error);
    res.status(500).json({ error: "Something went wrong. Please try again.", details: error.message });
  }
});

// Contact message submission
app.post("/api/contact", (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email, and message are required." });
  }

  const newMessage: ContactMessage = {
    id: `msg-${Date.now()}`,
    name,
    email,
    message,
    timestamp: new Date().toISOString()
  };

  contactMessages.unshift(newMessage);
  res.json({ success: true, message: "Your message has been received! It's added to the recruiter inbox.", data: newMessage });
});

// Get all logged recruiter messages
app.get("/api/messages", (req, res) => {
  res.json(contactMessages);
});

// Clear logged recruiter messages (reset)
app.post("/api/messages/reset", (req, res) => {
  contactMessages.splice(2); // Keep only the original two default messages
  res.json({ success: true, messages: contactMessages });
});

// Vite server middleware or production static asset serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
