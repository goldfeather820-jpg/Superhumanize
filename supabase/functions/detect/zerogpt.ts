/**
 * ZeroGPT Detector — PLACEHOLDER (Post-Launch)
 *
 * Will integrate with ZeroGPT's API for Pro+ tier users.
 * Popular free/low-cost AI detector.
 *
 * API docs: https://zerogpt.com/api
 * Cost: Free tier available, paid for higher volume
 */

import type { Detector, DetectionResult } from "./types.ts";

export class ZeroGPTDetector implements Detector {
  readonly provider = "zerogpt" as const;

  constructor(private apiKey?: string) {}

  async detect(text: string): Promise<DetectionResult> {
    if (!this.apiKey) {
      throw new Error("ZeroGPT API key not configured. This feature is not yet available.");
    }

    // TODO: Implement post-launch
    // API endpoint: POST https://api.zerogpt.com/api/detect/detectText
    // Headers: ApiKey: <key>
    // Body: { input_text: text }
    // Response: { is_human_written: 0.15, is_gpt_generated: 0.85, sentences: [...] }

    throw new Error("ZeroGPT integration not yet implemented. Coming soon.");
  }
}
