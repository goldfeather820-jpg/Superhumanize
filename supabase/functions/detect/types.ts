/**
 * Types for the AI detection system
 */

export type DetectorProvider = "internal" | "originality" | "zerogpt";

export interface DetectionRequest {
  text: string;
  provider?: DetectorProvider;
}

export interface DetectionResult {
  ai_score: number; // 0-100
  provider: DetectorProvider;
  details: DetectionDetails;
  sentence_scores: SentenceScore[];
}

export interface DetectionDetails {
  perplexity_score: number;    // 0-100 (higher = more human-like)
  burstiness_score: number;    // 0-100 (higher = more human-like)
  ai_phrase_density: number;   // 0-100 (higher = more AI-like)
  repetition_score: number;    // 0-100 (higher = more AI-like)
  sentence_uniformity: number; // 0-100 (higher = more AI-like)
}

export interface SentenceScore {
  text: string;
  score: number; // 0-100 AI probability
  flags: string[];
}

/**
 * Strategy pattern interface — all detectors implement this
 */
export interface Detector {
  readonly provider: DetectorProvider;
  detect(text: string): Promise<DetectionResult>;
}
