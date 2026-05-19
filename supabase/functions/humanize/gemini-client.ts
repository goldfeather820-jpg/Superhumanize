/**
 * Gemini API Client — Wrapper for Google Generative AI with streaming,
 * model fallback, and exponential backoff.
 *
 * Deno-compatible using fetch-based API calls (not the Node.js SDK).
 */

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export interface GeminiStreamOptions {
  model: string;
  systemPrompt: string;
  userMessage: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GeminiStreamChunk {
  text: string;
  done: boolean;
}

/**
 * Calls Gemini's streaming API and yields text chunks.
 * Implements exponential backoff on rate limit (429) and server errors (5xx).
 */
export async function* streamGemini(
  options: GeminiStreamOptions,
  apiKey: string
): AsyncGenerator<GeminiStreamChunk> {
  const { model, systemPrompt, userMessage, temperature = 0.9, maxOutputTokens = 8192 } = options;

  const url = `${GEMINI_API_BASE}/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const body = {
    contents: [
      { role: "user", parts: [{ text: userMessage }] },
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    generationConfig: {
      temperature,
      maxOutputTokens,
      topP: 0.95,
      topK: 40,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
    ],
  };

  const response = await fetchWithRetry(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new GeminiError(
      `Gemini API error (${response.status}): ${errorText}`,
      response.status
    );
  }

  if (!response.body) {
    throw new GeminiError("No response body from Gemini", 500);
  }

  // Parse SSE stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || ""; // Keep incomplete line in buffer

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6).trim();
        if (data === "[DONE]") {
          yield { text: "", done: true };
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            yield { text, done: false };
          }

          // Check if this is the final chunk
          const finishReason = parsed?.candidates?.[0]?.finishReason;
          if (finishReason === "STOP") {
            yield { text: "", done: true };
            return;
          }
        } catch {
          // Skip unparseable chunks (heartbeats, etc.)
        }
      }
    }
  }

  // End of stream
  yield { text: "", done: true };
}

/**
 * Non-streaming Gemini call — used for retries and Pass 3 (targeted rewrite).
 * Returns the complete text at once.
 */
export async function callGemini(
  options: GeminiStreamOptions,
  apiKey: string
): Promise<string> {
  const { model, systemPrompt, userMessage, temperature = 0.9, maxOutputTokens = 8192 } = options;

  const url = `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    contents: [
      { role: "user", parts: [{ text: userMessage }] },
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    generationConfig: {
      temperature,
      maxOutputTokens,
      topP: 0.95,
      topK: 40,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
    ],
  };

  const response = await fetchWithRetry(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new GeminiError(
      `Gemini API error (${response.status}): ${errorText}`,
      response.status
    );
  }

  const result = await response.json();
  const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new GeminiError("Empty response from Gemini", 500);
  }

  return text;
}

/**
 * Fetch with exponential backoff retry.
 * Retries on: 429 (rate limit), 500, 502, 503, 504
 */
async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, init);

      // Don't retry client errors (except 429)
      if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
        return response;
      }

      // Retry on 429 and 5xx
      if (response.status === 429 || response.status >= 500) {
        if (attempt < maxRetries) {
          const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 500;
          console.log(`Gemini retry ${attempt + 1}/${maxRetries} after ${Math.round(delay)}ms (status: ${response.status})`);
          await sleep(delay);
          continue;
        }
        return response; // Return last failed response
      }

      return response;
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 500;
        console.log(`Gemini retry ${attempt + 1}/${maxRetries} after ${Math.round(delay)}ms (network error)`);
        await sleep(delay);
      }
    }
  }

  throw lastError || new Error("Max retries exceeded");
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export class GeminiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "GeminiError";
  }

  get isRateLimit(): boolean {
    return this.status === 429;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}
