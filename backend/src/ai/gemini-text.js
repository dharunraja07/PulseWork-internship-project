
import { GoogleGenAI } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const ai = GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  : null;

export async function analyzeContent(content) {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Content is required for Gemini analysis.");
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: content,
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
}
