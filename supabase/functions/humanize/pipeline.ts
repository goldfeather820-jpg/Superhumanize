/**
 * Humanization Pipeline — Multi-pass orchestrator with detector feedback loop
 *
 * Flow:
 * 1. Validate input, check credits, select model
 * 2. Run Pass 1 (structural) — ALL tiers
 * 3. Run Pass 2 (stylistic) — Pro+ only
 * 4. Run Pass 3 (evasion) — Premium only
 * 5. Run AI detection on final output
 * 6. If score > threshold and retries remaining → retry with stronger params
 * 7. Return best result (lowest AI score)
 */

import { PLAN_CONFIGS, DETECTION } from "../_shared/constants.ts";
import { InternalDetector } from "../detect/internal.ts";
import { buildSystemPrompt, buildHumanizeUserMessage, type BuildPromptOptions } from "./prompts/prompt-builder.ts";
import { streamGemini, callGemini, GeminiError } from "./gemini-client.ts";
import { processInput, postProcessOutput, countWords, ValidationError } from "./text-processor.ts";
import type {
  WritingMode,
  Intensity,
  PassNumber,
  PlanTier,
  HumanizeResult,
  SSEEvent,
} from "./types.ts";

export interface PipelineOptions {
  text: string;
  mode: WritingMode;
  intensity: Intensity;
  userId: string;
  planTier: PlanTier;
}

export interface PipelineCallbacks {
  onEvent: (event: SSEEvent) => void;
}

/**
 * Main pipeline execution — orchestrates multi-pass humanization with feedback loop.
 */
export async function runPipeline(
  options: PipelineOptions,
  callbacks: PipelineCallbacks
): Promise<HumanizeResult> {
  const startTime = Date.now();
  const { text, mode, intensity, userId, planTier } = options;
  const { onEvent } = callbacks;
  const planConfig = PLAN_CONFIGS[planTier];
  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    throw new PipelineError("AI service not configured", "AI_PROVIDER_ERROR");
  }

  // Step 1: Validate and preprocess
  const input = processInput(text, planConfig.maxWords);

  // Validate mode access
  if (!planConfig.modes.includes(mode)) {
    throw new PipelineError(
      `Mode '${mode}' requires a Pro or Premium plan`,
      "INVALID_MODE"
    );
  }

  const totalPasses = planConfig.maxPasses;
  const { primary: primaryModel, fallback: fallbackModel } = planConfig.models;

  // Step 2: Run passes sequentially
  let currentText = input.cleanText;
  let modelUsed = primaryModel;
  let passesCompleted = 0;

  for (let pass = 1; pass <= totalPasses; pass++) {
    const passNumber = pass as PassNumber;

    onEvent({
      event: "status",
      data: { message: `Running pass ${pass}/${totalPasses}...`, pass, total_passes: totalPasses },
    });

    try {
      if (pass === 1) {
        // Pass 1: Stream to user for perceived speed
        currentText = await runPassStreaming(
          currentText, mode, intensity, passNumber, 0,
          primaryModel, apiKey, onEvent
        );
        modelUsed = primaryModel;
      } else {
        // Pass 2+: Non-streaming (output feeds into next pass or detector)
        currentText = await runPassNonStreaming(
          currentText, mode, intensity, passNumber, 0,
          primaryModel, apiKey
        );
        modelUsed = primaryModel;
      }
      passesCompleted = pass;
    } catch (error) {
      if (error instanceof GeminiError) {
        // Try fallback model
        console.warn(`Primary model failed (${error.status}), trying fallback: ${fallbackModel}`);
        try {
          currentText = await runPassNonStreaming(
            currentText, mode, intensity, passNumber, 0,
            fallbackModel, apiKey
          );
          modelUsed = fallbackModel;
          passesCompleted = pass;
        } catch (fallbackError) {
          // If both fail and we have at least 1 pass done, use what we have
          if (passesCompleted > 0) {
            console.error(`Fallback also failed on pass ${pass}, using pass ${passesCompleted} result`);
            break;
          }
          throw new PipelineError("AI service temporarily unavailable", "AI_PROVIDER_ERROR");
        }
      } else {
        throw error;
      }
    }
  }

  // Step 3: Post-process
  currentText = postProcessOutput(text, currentText, input);

  // Step 4: Run AI detection
  onEvent({
    event: "status",
    data: { message: "Analyzing AI detection score...", pass: totalPasses, total_passes: totalPasses },
  });

  const detector = new InternalDetector();
  let detectionResult = await detector.detect(currentText);
  let bestResult = currentText;
  let bestScore = detectionResult.ai_score;

  onEvent({
    event: "score",
    data: { ai_score: detectionResult.ai_score, details: detectionResult.details },
  });

  // Step 5: Feedback loop — retry if score too high
  if (detectionResult.ai_score > DETECTION.TARGET_SCORE) {
    const retryResult = await runFeedbackLoop(
      currentText, mode, intensity, totalPasses as PassNumber,
      detectionResult, primaryModel, fallbackModel, apiKey,
      onEvent, input
    );

    if (retryResult.score < bestScore) {
      bestResult = retryResult.text;
      bestScore = retryResult.score;
    }
  }

  // Step 6: Build final result
  const humanizedWordCount = countWords(bestResult);
  const processingTime = Date.now() - startTime;

  const result: HumanizeResult = {
    id: crypto.randomUUID(),
    humanized_text: bestResult,
    original_word_count: input.wordCount,
    humanized_word_count: humanizedWordCount,
    mode,
    intensity,
    passes_used: passesCompleted,
    ai_score_before: null, // Could run detector on original (costs time)
    ai_score_after: bestScore,
    model_used: modelUsed,
    credits_used: input.wordCount,
    credits_remaining: 0, // Filled by caller after deduction
    processing_time_ms: processingTime,
  };

  return result;
}

/**
 * Feedback loop: retry humanization with progressively stronger prompts
 * until AI score < threshold or max retries reached.
 */
async function runFeedbackLoop(
  text: string,
  mode: WritingMode,
  intensity: Intensity,
  lastPass: PassNumber,
  initialDetection: { ai_score: number; sentence_scores: Array<{ text: string; score: number }> },
  primaryModel: string,
  fallbackModel: string,
  apiKey: string,
  onEvent: (event: SSEEvent) => void,
  input: ReturnType<typeof processInput>
): Promise<{ text: string; score: number }> {
  let bestText = text;
  let bestScore = initialDetection.ai_score;
  let currentText = text;
  let lastSentenceScores = initialDetection.sentence_scores;

  for (let attempt = 1; attempt <= DETECTION.MAX_RETRIES; attempt++) {
    onEvent({
      event: "retry",
      data: { attempt, max_attempts: DETECTION.MAX_RETRIES, previous_score: bestScore },
    });

    onEvent({
      event: "status",
      data: {
        message: `Score ${bestScore}% > ${DETECTION.TARGET_SCORE}% target. Re-humanizing (attempt ${attempt}/${DETECTION.MAX_RETRIES})...`,
        pass: lastPass,
        total_passes: lastPass,
      },
    });

    try {
      // Get flagged sentences for targeted rewriting
      const flaggedSentences = lastSentenceScores
        .filter(s => s.score >= DETECTION.SENTENCE_FLAG_THRESHOLD)
        .map(s => ({ text: s.text, score: s.score }));

      // Run with retry boost prompt and flagged sentences
      const model = primaryModel;
      currentText = await runPassNonStreaming(
        currentText, mode, intensity, lastPass, attempt,
        model, apiKey, flaggedSentences
      );

      // Post-process
      currentText = postProcessOutput(text, currentText, input);

      // Re-detect
      const detector = new InternalDetector();
      const newDetection = await detector.detect(currentText);

      onEvent({
        event: "score",
        data: { ai_score: newDetection.ai_score, details: newDetection.details },
      });

      // Track best result
      if (newDetection.ai_score < bestScore) {
        bestText = currentText;
        bestScore = newDetection.ai_score;
      }

      // If below threshold, stop retrying
      if (newDetection.ai_score <= DETECTION.TARGET_SCORE) {
        break;
      }

      lastSentenceScores = newDetection.sentence_scores;
    } catch (error) {
      console.error(`Retry attempt ${attempt} failed:`, error);
      // Continue with best result so far
      break;
    }
  }

  return { text: bestText, score: bestScore };
}

/**
 * Run a single pass with streaming (for Pass 1 — user sees tokens in real-time).
 */
async function runPassStreaming(
  text: string,
  mode: WritingMode,
  intensity: Intensity,
  pass: PassNumber,
  retryAttempt: number,
  model: string,
  apiKey: string,
  onEvent: (event: SSEEvent) => void,
  flaggedSentences?: Array<{ text: string; score: number }>
): Promise<string> {
  const promptOptions: BuildPromptOptions = {
    mode, intensity, pass, retryAttempt, flaggedSentences,
  };

  const systemPrompt = buildSystemPrompt(promptOptions);
  const userMessage = buildHumanizeUserMessage(text, promptOptions);

  let fullText = "";

  const stream = streamGemini(
    { model, systemPrompt, userMessage, temperature: getTemperature(intensity, retryAttempt) },
    apiKey
  );

  for await (const chunk of stream) {
    if (chunk.done) break;
    fullText += chunk.text;
    onEvent({ event: "token", data: { text: chunk.text } });
  }

  return fullText;
}

/**
 * Run a single pass without streaming (for Pass 2+, retries).
 */
async function runPassNonStreaming(
  text: string,
  mode: WritingMode,
  intensity: Intensity,
  pass: PassNumber,
  retryAttempt: number,
  model: string,
  apiKey: string,
  flaggedSentences?: Array<{ text: string; score: number }>
): Promise<string> {
  const promptOptions: BuildPromptOptions = {
    mode, intensity, pass, retryAttempt, flaggedSentences,
  };

  const systemPrompt = buildSystemPrompt(promptOptions);
  const userMessage = buildHumanizeUserMessage(text, promptOptions);

  return await callGemini(
    { model, systemPrompt, userMessage, temperature: getTemperature(intensity, retryAttempt) },
    apiKey
  );
}

/**
 * Higher temperature for more aggressive/retry = more creative output.
 */
function getTemperature(intensity: Intensity, retryAttempt: number): number {
  const base = intensity === "light" ? 0.7 : intensity === "medium" ? 0.9 : 1.1;
  // Increase slightly on retries for more variation
  return Math.min(1.5, base + retryAttempt * 0.1);
}

export class PipelineError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "PipelineError";
  }
}
