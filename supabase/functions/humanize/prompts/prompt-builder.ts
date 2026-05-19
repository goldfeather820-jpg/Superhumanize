/**
 * Prompt Builder — Composes the final system prompt from mode + intensity + pass components
 */

import { BASE_SYSTEM_PROMPT, buildUserMessage } from "./base-system.ts";
import { STANDARD_MODE_PROMPT } from "./modes/standard.ts";
import { ACADEMIC_MODE_PROMPT } from "./modes/academic.ts";
import { CREATIVE_MODE_PROMPT } from "./modes/creative.ts";
import { CASUAL_MODE_PROMPT } from "./modes/casual.ts";
import { FORMAL_MODE_PROMPT } from "./modes/formal.ts";
import { MARKETING_MODE_PROMPT } from "./modes/marketing.ts";
import { ESSAY_MODE_PROMPT } from "./modes/essay.ts";
import { TECHNICAL_MODE_PROMPT } from "./modes/technical.ts";
import { LIGHT_INTENSITY_PROMPT } from "./intensities/light.ts";
import { MEDIUM_INTENSITY_PROMPT } from "./intensities/medium.ts";
import { AGGRESSIVE_INTENSITY_PROMPT } from "./intensities/aggressive.ts";
import { PASS_1_STRUCTURAL_PROMPT } from "./passes/pass-1-structural.ts";
import { PASS_2_STYLISTIC_PROMPT } from "./passes/pass-2-stylistic.ts";
import { PASS_3_EVASION_PROMPT } from "./passes/pass-3-evasion.ts";
import type { WritingMode, Intensity, PassNumber } from "../types.ts";

// Mode prompt map
const MODE_PROMPTS: Record<WritingMode, string> = {
  standard: STANDARD_MODE_PROMPT,
  academic: ACADEMIC_MODE_PROMPT,
  creative: CREATIVE_MODE_PROMPT,
  casual: CASUAL_MODE_PROMPT,
  formal: FORMAL_MODE_PROMPT,
  marketing: MARKETING_MODE_PROMPT,
  essay: ESSAY_MODE_PROMPT,
  technical: TECHNICAL_MODE_PROMPT,
};

// Intensity prompt map
const INTENSITY_PROMPTS: Record<Intensity, string> = {
  light: LIGHT_INTENSITY_PROMPT,
  medium: MEDIUM_INTENSITY_PROMPT,
  aggressive: AGGRESSIVE_INTENSITY_PROMPT,
};

// Pass prompt map
const PASS_PROMPTS: Record<PassNumber, string> = {
  1: PASS_1_STRUCTURAL_PROMPT,
  2: PASS_2_STYLISTIC_PROMPT,
  3: PASS_3_EVASION_PROMPT,
};

/**
 * Additional context injected on retry attempts to strengthen humanization
 */
const RETRY_BOOST_PROMPTS: Record<number, string> = {
  1: `## RETRY ATTEMPT #1 — STRONGER HUMANIZATION REQUIRED

The previous output still scored above 15% on AI detection. You need to:
- Increase sentence length variance even more
- Add more unexpected word choices
- Break any remaining formulaic patterns
- Insert 2-3 additional sentence fragments or very short sentences
- Make at least one paragraph start with something unexpected`,

  2: `## RETRY ATTEMPT #2 — MAXIMUM HUMANIZATION

The text has STILL not passed AI detection after two attempts. Apply AGGRESSIVE changes:
- Rewrite every sentence that could possibly be flagged
- Add multiple conversational asides, em-dashes, and fragments
- Use unexpected sentence starters throughout
- Break ALL remaining parallel structures
- Make the text sound like someone who writes for a living, not a language model
- Prioritize unpredictability over polish
- Add 3-4 very short sentences (under 5 words) scattered throughout`,

  3: `## FINAL RETRY — ABSOLUTE MAXIMUM DEVIATION

This is the LAST attempt. The text must pass. Apply every humanization technique at once:
- Complete sentence-level rewrite of anything even slightly formulaic
- Maximum burstiness: at least 5 very short sentences per 500 words
- Maximum perplexity: choose the LEAST predictable (but still accurate) phrasing
- Add subtle imperfections: fragments, self-corrections, parentheticals
- Start at least 3 sentences with conjunctions ("But," "And," "So")
- Include at least 1 rhetorical question per 500 words
- Let some thoughts trail off or end abruptly
- DO NOT sacrifice meaning — but sacrifice elegance for humanness`,
};

export interface BuildPromptOptions {
  mode: WritingMode;
  intensity: Intensity;
  pass: PassNumber;
  retryAttempt?: number; // 0 = first try, 1-3 = retry attempts
  flaggedSentences?: Array<{ text: string; score: number }>; // For Pass 3
}

/**
 * Builds the complete system prompt by composing all components.
 *
 * Structure:
 * 1. Base system prompt (always)
 * 2. Mode-specific prompt
 * 3. Intensity prompt
 * 4. Pass-specific prompt
 * 5. Retry boost (if applicable)
 */
export function buildSystemPrompt(options: BuildPromptOptions): string {
  const { mode, intensity, pass, retryAttempt = 0 } = options;

  const parts: string[] = [
    BASE_SYSTEM_PROMPT,
    "\n\n---\n\n",
    MODE_PROMPTS[mode],
    "\n\n---\n\n",
    INTENSITY_PROMPTS[intensity],
    "\n\n---\n\n",
    PASS_PROMPTS[pass],
  ];

  // Add retry boost if this is a retry attempt
  if (retryAttempt > 0 && retryAttempt <= 3) {
    parts.push("\n\n---\n\n");
    parts.push(RETRY_BOOST_PROMPTS[retryAttempt]);
  }

  return parts.join("");
}

/**
 * Builds the user message for the humanization request.
 * For Pass 3 (evasion), includes flagged sentences with their scores.
 */
export function buildHumanizeUserMessage(
  text: string,
  options: BuildPromptOptions
): string {
  if (options.pass === 3 && options.flaggedSentences?.length) {
    return buildPass3UserMessage(text, options.flaggedSentences);
  }
  return buildUserMessage(text);
}

/**
 * For Pass 3: marks flagged sentences in the text so the model knows what to target.
 */
function buildPass3UserMessage(
  text: string,
  flaggedSentences: Array<{ text: string; score: number }>
): string {
  let markedText = text;

  // Sort by score descending (mark highest-scoring first)
  const sorted = [...flaggedSentences].sort((a, b) => b.score - a.score);

  for (const { text: sentence, score } of sorted) {
    // Replace the sentence with a flagged version
    const marker = `[FLAG:${Math.round(score)}%] ${sentence}`;
    markedText = markedText.replace(sentence, marker);
  }

  return `<text_to_rewrite>
${markedText}
</text_to_rewrite>

Rewrite ONLY the sentences marked with [FLAG:XX%] — they scored high on AI detection. Leave unmarked sentences unchanged. Remove all [FLAG:XX%] markers from your output. Output the COMPLETE text.`;
}

/**
 * Returns a cache key for the system prompt (for Gemini context caching).
 * Same mode+intensity+pass combo = same system prompt = cacheable.
 */
export function getPromptCacheKey(options: BuildPromptOptions): string {
  return `prompt:${options.mode}:${options.intensity}:${options.pass}:retry${options.retryAttempt ?? 0}`;
}
