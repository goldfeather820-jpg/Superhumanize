/**
 * Originality.ai Detector — PLACEHOLDER (Post-Launch)
 *
 * Will integrate with Originality.ai's API for Premium tier users.
 * Most accurate commercial AI detector available.
 *
 * API docs: https://docs.originality.ai/
 * Cost: ~$0.01 per 100 words
 */

import type { Detector, DetectionResult } from "./types.ts";

export class OriginalityDetector implements Detector {
  readonly provider = "originality" as const;

  constructor(private apiKey?: string) {}

  async detect(text: string): Promise<DetectionResult> {
    if (!this.apiKey) {
      throw new Error("Originality.ai API key not configured. This feature is not yet available.");
    }

    // TODO: Implement post-launch
    // API endpoint: POST https://api.originality.ai/api/v1/scan/ai
    // Headers: X-OAI-API-KEY: <key>
    // Body: { content: text, aiModelVersion: "1" }
    // Response: { score: { ai: 0.85, original: 0.15 } }

    throw new Error("Originality.ai integration not yet implemented. Coming soon.");
  }
}
