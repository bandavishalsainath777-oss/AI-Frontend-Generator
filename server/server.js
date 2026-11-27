
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

import authRoutes from "./auth.js";
import projectRoutes from "./projects.js";

dotenv.config();

const app = express();

// -------------------------------
// MIDDLEWARE
// -------------------------------

app.use(cors());

app.use(express.json({ limit: "15mb" }));

// -------------------------------
// ENVIRONMENT CHECKS
// -------------------------------

if (!process.env.GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is missing in .env");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error("ERROR: JWT_SECRET is missing in .env");
  process.exit(1);
}

// -------------------------------
// GEMINI CONFIGURATION
// -------------------------------

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const PORT = process.env.PORT || 5001;

// -------------------------------
// AUTHENTICATION ROUTES
// -------------------------------

app.use("/api/auth", authRoutes);

// -------------------------------
// PROJECT CRUD ROUTES
// -------------------------------

app.use("/api/projects", projectRoutes);

// Direct diagnostic route
app.get("/api/projects-check", (req, res) => {
  res.json({
    message: "Projects route check is working!",
  });
});

// -------------------------------
// GEMINI HELPER FUNCTIONS
// -------------------------------

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getErrorStatus(error) {
  return Number(
    error.status ||
    error.statusCode ||
    error.code ||
    0
  );
}

async function generateWithRetry(contents) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`Gemini attempt ${attempt}/2`);

      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          maxOutputTokens: 12000,
        },
      });

      return response;
    } catch (error) {
      const status = getErrorStatus(error);

      console.error("Gemini error:", error.message);

      if (
        ![429, 500, 503].includes(status) ||
        attempt === 2
      ) {
        throw error;
      }

      console.log("Retrying after 2 seconds...");

      await sleep(2000);
    }
  }

  throw new Error("Gemini generation failed.");
}

// -------------------------------
// HOME ROUTE
// -------------------------------

app.get("/", (req, res) => {
  res.json({
    message: "AI Frontend Generator backend is running!",
    model: MODEL,
  });
});

// -------------------------------
// PROJECT ROUTER TEST
// -------------------------------

app.get("/api/projects-direct-test", (req, res) => {
  res.json({
    message: "Direct projects test route is working!",
  });
});

// -------------------------------
// AI WEBSITE GENERATION
// -------------------------------

app.post("/api/generate", async (req, res) => {
  try {
    const {
      prompt,
      imageBase64,
      screenshot,
      imageMimeType,
    } = req.body;

    const userPrompt =
      typeof prompt === "string" ? prompt.trim() : "";

    const imageInput = imageBase64 || screenshot || null;

    if (!userPrompt && !imageInput) {
      return res.status(400).json({
        message: "Please enter a prompt or upload a screenshot.",
      });
    }

    const parts = [];

    // SCREENSHOT PROCESSING

    if (imageInput) {
      let base64 = imageInput;
      let mimeType = imageMimeType || "image/png";

      if (typeof imageInput !== "string") {
        return res.status(400).json({
          message: "Invalid screenshot data.",
        });
      }

      if (imageInput.startsWith("data:")) {
        const match = imageInput.match(
          /^data:(image\/(?:png|jpeg|webp));base64,([\s\S]+)$/
        );

        if (!match) {
          return res.status(400).json({
            message: "Invalid image. Use PNG, JPG or WEBP.",
          });
        }

        mimeType = match[1];
        base64 = match[2];
      }

      if (
        !["image/png", "image/jpeg", "image/webp"].includes(mimeType)
      ) {
        return res.status(400).json({
          message: "Only PNG, JPG and WEBP images are supported.",
        });
      }

      if (
        !base64 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)
      ) {
        return res.status(400).json({
          message: "Invalid screenshot data.",
        });
      }

      parts.push({
        inlineData: {
          mimeType,
          data: base64,
        },
      });
    }

    // GEMINI INSTRUCTIONS

    const instructions = `
You are an expert UI/UX designer and frontend developer.

USER REQUIREMENT:
${userPrompt || "Recreate the uploaded screenshot as a website."}

YOUR TASK:
Generate a complete, attractive and responsive website.

${imageInput ? `
SCREENSHOT MODE:
- Analyze the uploaded screenshot carefully.
- Identify navbar, sections, cards and buttons.
- Recreate the design as closely as possible.
- Match colors, spacing and typography.
` : `
PROMPT MODE:
- Understand the user's requirements.
- Create a suitable modern website.
- Include all requested sections.
`}

GENERAL REQUIREMENTS:
1. Return a complete HTML document.
2. Include CSS inside a style tag.
3. Include JavaScript when required.
4. Make buttons and interactions functional.
5. Make the website responsive.
6. Use attractive colors and typography.
7. Use suitable images and sample content.
8. Avoid unnecessary placeholder content.
9. Return only HTML code.
10. Do not use Markdown code fences.
11. Start with <!DOCTYPE html>.
`;

    parts.push({
      text: instructions,
    });

    console.log("--------------------------------");
    console.log("New website generation request");
    console.log("Mode:", imageInput ? "Screenshot" : "Prompt");
    console.log("--------------------------------");

    const response = await generateWithRetry([
      {
        role: "user",
        parts,
      },
    ]);

    let html = response.text || "";

    // REMOVE MARKDOWN CODE FENCES

    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    // VALIDATE GENERATED HTML

    if (
      !html ||
      !/<html[\s>]/i.test(html) ||
      !/<!doctype html>/i.test(html)
    ) {
      return res.status(502).json({
        message:
          "AI did not return a complete HTML document. Please try again.",
      });
    }

    console.log("Website generated successfully!");

    return res.status(200).json({
      message: "Website generated successfully!",
      html,
    });

  } catch (error) {
    const status = getErrorStatus(error);

    console.error("Gemini error:", error.message);

    if (status === 429) {
      return res.status(429).json({
        message: "Gemini API quota or rate limit reached.",
      });
    }

    if (status === 503 || status === 500) {
      return res.status(status).json({
        message: "Gemini service is temporarily unavailable.",
      });
    }

    if (status === 404) {
      return res.status(404).json({
        message: `Gemini model "${MODEL}" was not found.`,
      });
    }

    if (status === 400) {
      return res.status(400).json({
        message: error.message || "Invalid Gemini API request.",
      });
    }

    return res.status(500).json({
      message: error.message || "Website generation failed.",
    });
  }
});

// -------------------------------
// UNKNOWN API ROUTES
// -------------------------------

app.use("/api", (req, res) => {
  console.log("Unknown API route:", req.method, req.originalUrl);

  res.status(404).json({
    message: "API route not found",
    path: req.originalUrl,
  });
});

// -------------------------------
// SERVER START
// -------------------------------

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("AI Frontend Generator Backend");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Model: ${MODEL}`);
  console.log("Authentication: Enabled");
  console.log("CRUD Operations: Enabled");
  console.log("Projects router mounted: Yes");
  console.log("Status: Running");
  console.log("--------------------------------");
});
