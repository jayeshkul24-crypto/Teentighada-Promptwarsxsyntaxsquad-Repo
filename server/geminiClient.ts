import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

// Fastest Gemini Flash models for sub-20s multi-agent orchestration:
// - Mastermind & Workhorse: gemini-3.1-flash-lite (minimal thinking, lowest latency)
// - Devil's Advocate: gemini-4-hydrogen with ThinkingLevel.LOW (Flash 4 speed + sharp auditing)
export const MODELS = {
  MASTERMIND: 'gemini-3.1-flash-lite',
  WORKHORSE: 'gemini-3.1-flash-lite',
  DEVILS_ADVOCATE: 'gemini-4-hydrogen',
} as const;

export async function withRetry<T>(
  fn: () => Promise<T>,
  label: string,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('not configured')
      ) {
        throw err;
      }
      if (attempt < maxAttempts) {
        const delayMs = 350 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`${label} failed after ${maxAttempts} attempts: ${finalMsg}`);
}

export function safeParseJson<T>(rawText: string | undefined, fallbackLabel: string): T {
  const text = (rawText ?? '').trim();
  if (!text) {
    throw new Error(`${fallbackLabel} returned an empty response.`);
  }
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    throw new Error(
      `${fallbackLabel} returned invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`
    );
  }
}
