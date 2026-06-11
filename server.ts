import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize server-side Gemini client
const geminiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (geminiApiKey) {
  ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      }
    }
  });
} else {
  console.warn("GEMINI_API_KEY was not found inside server environment. AI assistant will run in basic offline simulation mode.");
}

// 1. API Endpoint: Movie Buddy chat route proxy
app.post("/api/movie-buddy", async (req, res) => {
  const { messages, userPreferences } = req.body;
  
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid messages body payload." });
  }

  // Format messages into string contents for Gemini generateContent
  const conversationHistory = messages.map((m: any) => {
    const roleName = m.sender === "user" ? "User" : "MovieBuddy";
    return `${roleName}: ${m.text}`;
  }).join("\n");

  const prompt = `${conversationHistory}\nMovieBuddy (Persian cinematic advisor):`;

  if (!ai) {
    // Elegant basic simulated responses if API key is not present
    return res.json({
      text: "دوست من، من در حال حاضر در حالت آفلاین هستم چون کلید API تنظیم نشده است. اما به عنوان دستیار MovieBaz به شما پیشنهاد می‌کنم فیلم‌های زیبای Inception یا Interstellar را در لیست خود قرار دهید! فیلم محبوب شما در چه ژانری است؟"
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: `You are MovieBuddy, a friendly and extremely knowledgeable Iranian cinema expert and personal movie recommendation advisor integrated into the MovieBaz application.
Your mission is to help movie lovers find great films and TV shows to watch based on their moods, favorite genres, actors, or runtime constraints.
Always write first in fluent, friendly Persian (Farsi) with warm conversational undertones, using emojis when helpful, and optionally provide titles/technical names in English so users can easily find them.
Provide rich cinematic insights, actor highlights, director facts, or historical context. Keep recommendations concise, engaging, and structured like a native chat application.`
      }
    });

    const replyText = response.text || "من متوجه سوال شما نشدم. لطفا دوباره تلاش کنید.";
    res.json({ text: replyText });
  } catch (error: any) {
    console.error("Gemini API call failed:", error);
    res.status(500).json({ error: "Failed to communicate with AI model: " + error.message });
  }
});

// 2. Client assets serving & development middleware setup
async function setupViteMiddleware() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode. Mounting Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving build outputs in production environment...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MovieBaz Android server running on http://0.0.0.0:${PORT}`);
  });
}

setupViteMiddleware().catch((err) => {
  console.error("Failed to bootstrap application:", err);
});
