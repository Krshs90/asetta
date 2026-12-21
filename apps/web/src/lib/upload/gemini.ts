import { GoogleGenerativeAI } from "@google/generative-ai";
import { parseAiAssessments } from "./aiResponse";
import type { ExtractedAssessment } from "./normalize";
import { ASSESSMENTS_SCHEMA, SYSTEM_INSTRUCTION, extractionPrompt } from "./prompt";

/** Gemini's own daily quota or its rate limit stopped the call: the file gets nothing, no fallback. */
export class GeminiLimitError extends Error {
  constructor(readonly limit: "DAILY_QUOTA_EXCEEDED" | "RATE_LIMITED") {
    super(limit);
    this.name = "GeminiLimitError";
  }
}

async function extractAssessmentsAI(text: string, localDate: string): Promise<string> {
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!geminiApiKey) {
    throw new Error("Gemini API key not configured");
  }

  const genAI = new GoogleGenerativeAI(geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: { responseMimeType: "application/json", responseSchema: ASSESSMENTS_SCHEMA },
  });

  try {
    const result = await model.generateContent(extractionPrompt(text, localDate));
    const response = await result.response;
    return response.text();
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "";
    const errorObj = error as { status?: number };
    const errorStatus = errorObj.status;

    if (errorStatus === 429 || errorMessage.includes("429")) {
      if (
        errorMessage.includes("quota exceeded") ||
        errorMessage.includes("quota exhausted") ||
        errorMessage.includes("daily limit") ||
        errorMessage.includes("QUOTA_EXCEEDED")
      ) {
        throw new GeminiLimitError("DAILY_QUOTA_EXCEEDED");
      } else {
        throw new GeminiLimitError("RATE_LIMITED");
      }
    } else if (
      errorMessage.includes("quota") ||
      errorMessage.includes("rate limit") ||
      errorMessage.includes("QUOTA_EXCEEDED")
    ) {
      if (
        errorMessage.includes("quota exceeded") ||
        errorMessage.includes("quota exhausted") ||
        errorMessage.includes("daily limit")
      ) {
        throw new GeminiLimitError("DAILY_QUOTA_EXCEEDED");
      } else {
        throw new GeminiLimitError("RATE_LIMITED");
      }
    }
    throw error;
  }
}

/**
 * Runs AI extraction over the PDF text and returns validated assessments.
 * Throws a `GeminiLimitError` for Gemini's own quota or rate limit; any other throw makes
 * `assessmentsFromText` fall back to the regex-based extraction.
 */
export async function extractAssessmentsWithAI(
  extractedText: string,
  localDate: string,
): Promise<ExtractedAssessment[]> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API not configured");
  }

  const aiContent = await extractAssessmentsAI(extractedText, localDate);

  return parseAiAssessments(aiContent, extractedText, localDate);
}
