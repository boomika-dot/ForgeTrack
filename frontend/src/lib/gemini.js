import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

if (!apiKey) {
  console.warn('Gemini API Key is missing. Please set VITE_GEMINI_API_KEY in your .env.local file.');
}

// Stub for now. We will configure this in Phase 4 for the CSV Import Agent.
export const genAI = new GoogleGenerativeAI(apiKey);
