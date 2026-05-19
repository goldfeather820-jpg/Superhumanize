/**
 * Shared constants — Single source of truth for the entire application.
 * Change BRAND values here to rebrand the entire app.
 */

import type { PlanConfig, PlanTier, WritingMode } from "../humanize/types.ts";

// ============================================
// BRAND (change these to rebrand)
// ============================================
export const BRAND = {
  NAME: "HumanizeAI",
  TAGLINE: "Make AI text undetectable",
  DOMAIN: "humanizeai.com",
  SUPPORT_EMAIL: "support@humanizeai.com",
  FROM_EMAIL: "noreply@humanizeai.com",
} as const;

// ============================================
// PLAN CONFIGURATION
// ============================================
export const PLAN_CONFIGS: Record<PlanTier, PlanConfig> = {
  free: {
    maxWords: 500,
    maxPasses: 1,
    modes: ["standard", "casual", "formal"],
    monthlyCredits: 500,
    models: {
      primary: "gemini-2.5-flash-lite",
      fallback: "gemini-2.0-flash-lite",
    },
    rateLimit: 10, // req/min
  },
  pro: {
    maxWords: 2000,
    maxPasses: 2,
    modes: [
      "standard", "academic", "creative", "casual",
      "formal", "marketing", "essay", "technical",
    ],
    monthlyCredits: 50_000,
    models: {
      primary: "gemini-2.5-flash",
      fallback: "gemini-2.5-flash-lite",
    },
    rateLimit: 30,
  },
  premium: {
    maxWords: 10_000,
    maxPasses: 3,
    modes: [
      "standard", "academic", "creative", "casual",
      "formal", "marketing", "essay", "technical",
    ],
    monthlyCredits: 200_000,
    models: {
      primary: "gemini-2.5-pro",
      fallback: "gemini-2.5-flash",
    },
    rateLimit: 60,
  },
};

// ============================================
// DETECTION THRESHOLDS
// ============================================
export const DETECTION = {
  /** Target AI score (below this = pass) */
  TARGET_SCORE: 15,
  /** Max auto-retry attempts */
  MAX_RETRIES: 3,
  /** Score above which a sentence is flagged for Pass 3 */
  SENTENCE_FLAG_THRESHOLD: 70,
} as const;

// ============================================
// AI WORD REPLACEMENTS
// Common AI-generated words and their human alternatives.
// Used by both the prompt system and the internal detector.
// ============================================
export const AI_WORD_LIST: Record<string, string[]> = {
  "delve": ["dig into", "explore", "look at", "examine", "get into"],
  "tapestry": ["mix", "blend", "collection", "mosaic"],
  "multifaceted": ["complex", "layered", "nuanced", "varied"],
  "leverage": ["use", "build on", "take advantage of", "employ"],
  "robust": ["strong", "solid", "reliable", "sturdy"],
  "navigate": ["handle", "work through", "manage", "deal with"],
  "landscape": ["space", "field", "world", "scene", "arena"],
  "realm": ["area", "field", "domain", "world", "space"],
  "journey": ["process", "path", "experience", "progression"],
  "embark": ["start", "begin", "kick off", "launch into"],
  "crucial": ["important", "key", "critical", "essential"],
  "vital": ["essential", "key", "necessary", "important"],
  "paramount": ["most important", "top priority", "essential"],
  "significantly": ["a lot", "greatly", "noticeably", "substantially"],
  "utilize": ["use"],
  "facilitate": ["help", "enable", "make easier", "support"],
  "implement": ["build", "set up", "create", "put in place"],
  "comprehensive": ["full", "complete", "thorough", "detailed"],
  "innovative": ["new", "fresh", "creative", "novel"],
  "furthermore": ["also", "plus", "and", "besides", "on top of that"],
  "moreover": ["also", "what's more", "and", "additionally"],
  "consequently": ["so", "as a result", "which means", "because of this"],
  "nevertheless": ["but", "still", "even so", "yet", "that said"],
  "underscore": ["highlight", "show", "point out", "emphasize"],
  "elucidate": ["explain", "clarify", "spell out", "make clear"],
  "meticulous": ["careful", "detailed", "thorough", "precise"],
  "intricate": ["complex", "detailed", "involved", "sophisticated"],
  "pivotal": ["key", "turning-point", "central", "decisive"],
  "cornerstone": ["foundation", "basis", "core", "backbone"],
  "spearhead": ["lead", "drive", "champion", "push forward"],
  "foster": ["encourage", "build", "promote", "cultivate"],
  "bolster": ["strengthen", "support", "boost", "reinforce"],
  "encompass": ["include", "cover", "span", "take in"],
  "streamline": ["simplify", "speed up", "make efficient", "smooth out"],
  "synergy": ["collaboration", "combined effect", "teamwork"],
  "paradigm": ["model", "framework", "approach", "way of thinking"],
  "endeavor": ["effort", "attempt", "try", "venture"],
  "testament": ["proof", "evidence", "sign", "demonstration"],
};

// AI phrase patterns (full phrases, not just words)
export const AI_PHRASE_PATTERNS: string[] = [
  "it's important to note that",
  "it's worth noting that",
  "it's worth mentioning that",
  "in today's rapidly",
  "in today's fast-paced",
  "in today's digital",
  "in the realm of",
  "when it comes to",
  "in conclusion",
  "to summarize",
  "this serves as a",
  "one of the key",
  "plays a crucial role",
  "plays a vital role",
  "it is essential to",
  "it is important to",
  "a testament to",
  "stands as a testament",
  "sheds light on",
  "paves the way for",
  "at the end of the day",
  "in light of",
  "with that being said",
  "having said that",
  "on the other hand",
  "by the same token",
  "in a nutshell",
  "all things considered",
  "moving forward",
  "going forward",
  "at the forefront",
  "a myriad of",
  "a plethora of",
  "in this day and age",
  "the fact of the matter",
  "it goes without saying",
  "needless to say",
];

// ============================================
// PRICING (for display and Stripe)
// ============================================
export const PRICING = {
  pro: {
    monthly: 15_00, // cents
    annual: 12_00, // cents per month (20% off)
    annualTotal: 144_00,
  },
  premium: {
    monthly: 30_00,
    annual: 24_00,
    annualTotal: 288_00,
  },
  creditPacks: {
    small: { words: 10_000, price: 5_00 },
    large: { words: 50_000, price: 20_00 },
  },
} as const;

// ============================================
// LIMITS
// ============================================
export const LIMITS = {
  /** Max presets per user */
  MAX_PRESETS: 20,
  /** Max history items to display */
  MAX_HISTORY_ITEMS: 50,
  /** Max processing time before timeout (ms) */
  MAX_PROCESSING_TIME: 60_000,
  /** Max input text size in characters */
  MAX_INPUT_CHARS: 60_000,
} as const;
