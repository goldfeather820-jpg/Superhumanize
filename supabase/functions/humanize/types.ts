/**
 * Shared types for the humanization Edge Function
 */

export type WritingMode =
  | "standard"
  | "academic"
  | "creative"
  | "casual"
  | "formal"
  | "marketing"
  | "essay"
  | "technical";

export type Intensity = "light" | "medium" | "aggressive";

export type PassNumber = 1 | 2 | 3;

export type PlanTier = "free" | "pro" | "premium";

export type DetectorProvider = "internal" | "originality" | "zerogpt";

export interface HumanizeRequest {
  text: string;
  mode: WritingMode;
  intensity: Intensity;
}

export interface HumanizeResult {
  id: string;
  humanized_text: string;
  original_word_count: number;
  humanized_word_count: number;
  mode: WritingMode;
  intensity: Intensity;
  passes_used: number;
  ai_score_before: number | null;
  ai_score_after: number;
  model_used: string;
  credits_used: number;
  credits_remaining: number;
  processing_time_ms: number;
}

export interface DetectionResult {
  ai_score: number; // 0-100
  provider: DetectorProvider;
  details: {
    perplexity_score: number;
    burstiness_score: number;
    ai_phrase_density: number;
    repetition_score: number;
    sentence_uniformity: number;
  };
  sentence_scores: SentenceScore[];
}

export interface SentenceScore {
  text: string;
  score: number; // 0-100 AI probability
  flags: string[];
}

export interface PlanConfig {
  maxWords: number;
  maxPasses: number;
  modes: WritingMode[];
  monthlyCredits: number;
  models: {
    primary: string;
    fallback: string;
  };
  rateLimit: number; // requests per minute
}

export interface UserContext {
  id: string;
  email: string;
  plan_tier: PlanTier;
  credits_remaining: number;
  bonus_credits: number;
}

// SSE Event types sent during streaming
export type SSEEvent =
  | { event: "status"; data: { message: string; pass: number; total_passes: number } }
  | { event: "token"; data: { text: string } }
  | { event: "score"; data: { ai_score: number; details?: DetectionResult["details"] } }
  | { event: "retry"; data: { attempt: number; max_attempts: number; previous_score: number } }
  | { event: "done"; data: HumanizeResult }
  | { event: "error"; data: { code: string; message: string } };
