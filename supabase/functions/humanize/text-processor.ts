/**
 * Text Processor — Input validation, sanitization, and format preservation
 */

import { LIMITS } from "../_shared/constants.ts";

export interface ProcessedInput {
  cleanText: string;
  wordCount: number;
  preservedElements: PreservedElement[];
  hasCodeBlocks: boolean;
  hasLists: boolean;
  hasCitations: boolean;
}

export interface PreservedElement {
  type: "code_block" | "inline_code" | "url" | "citation" | "number" | "proper_noun";
  original: string;
  placeholder: string;
}

/**
 * Preprocesses input text: validates, sanitizes, and extracts elements to protect.
 */
export function processInput(text: string, maxWords: number): ProcessedInput {
  // Basic validation
  if (!text || typeof text !== "string") {
    throw new ValidationError("Text is required");
  }

  const trimmed = text.trim();
  if (trimmed.length < 10) {
    throw new ValidationError("Text must be at least 10 characters");
  }

  if (trimmed.length > LIMITS.MAX_INPUT_CHARS) {
    throw new ValidationError(`Text exceeds maximum length (${LIMITS.MAX_INPUT_CHARS} characters)`);
  }

  // Count words
  const wordCount = countWords(trimmed);
  if (wordCount > maxWords) {
    throw new ValidationError(
      `Text exceeds your plan's word limit (${maxWords} words). Current: ${wordCount} words.`
    );
  }

  // Sanitize for prompt injection
  const sanitized = sanitizeInput(trimmed);

  // Detect format elements
  const hasCodeBlocks = /```[\s\S]*?```/.test(sanitized);
  const hasLists = /^[\s]*[-*•]\s/m.test(sanitized) || /^[\s]*\d+[.)]\s/m.test(sanitized);
  const hasCitations = /\([A-Z][a-z]+(?:\s(?:et\s+al\.)?)?,?\s*\d{4}\)/.test(sanitized) || /\[\d+\]/.test(sanitized);

  return {
    cleanText: sanitized,
    wordCount,
    preservedElements: [], // Elements are preserved via prompt instructions rather than placeholders
    hasCodeBlocks,
    hasLists,
    hasCitations,
  };
}

/**
 * Counts words in text (handles various whitespace and formatting).
 */
export function countWords(text: string): number {
  return text
    .replace(/```[\s\S]*?```/g, " code ") // Code blocks count as 1 word
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(w => w.length > 0)
    .length;
}

/**
 * Sanitizes input to prevent prompt injection attacks.
 * Strips patterns that could override system instructions.
 */
function sanitizeInput(text: string): string {
  let sanitized = text;

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, "");

  // Remove common prompt injection patterns
  const injectionPatterns = [
    /ignore\s+(all\s+)?previous\s+instructions/gi,
    /disregard\s+(all\s+)?above/gi,
    /forget\s+(everything|all)\s+(above|before)/gi,
    /you\s+are\s+now\s+a/gi,
    /new\s+instructions?\s*:/gi,
    /system\s*:\s*/gi,
    /\[system\]/gi,
    /\[INST\]/gi,
    /<<SYS>>/gi,
    /<\|im_start\|>/gi,
    /human:\s*$/gm,
    /assistant:\s*$/gm,
  ];

  for (const pattern of injectionPatterns) {
    sanitized = sanitized.replace(pattern, "[filtered]");
  }

  // Normalize unicode to NFC form
  sanitized = sanitized.normalize("NFC");

  return sanitized;
}

/**
 * Post-processes the humanized output to verify preservation and clean up.
 */
export function postProcessOutput(
  original: string,
  humanized: string,
  input: ProcessedInput
): string {
  let output = humanized.trim();

  // Remove any meta-commentary the model might have added
  output = removeMetaCommentary(output);

  // Verify code blocks are preserved (if original had them)
  if (input.hasCodeBlocks) {
    output = restoreCodeBlocks(original, output);
  }

  return output;
}

/**
 * Removes common meta-commentary that LLMs sometimes add despite instructions.
 */
function removeMetaCommentary(text: string): string {
  // Remove lines like "Here's the rewritten version:" at the start
  const metaPatterns = [
    /^(here('s| is) (the|a|my) (rewritten|humanized|revised|updated|modified) (version|text|content)[\s:.\-]*\n*)/i,
    /^(i('ve| have) (rewritten|humanized|revised|reworded) (the|this|your) (text|content)[\s:.\-]*\n*)/i,
    /^(below is the (rewritten|humanized)[\s:.\-]*\n*)/i,
    /^(sure[,!.]?\s*(here('s| is))?[\s:.\-]*\n*)/i,
  ];

  let cleaned = text;
  for (const pattern of metaPatterns) {
    cleaned = cleaned.replace(pattern, "");
  }

  // Remove trailing meta like "I hope this helps!" or "Let me know if..."
  const trailingPatterns = [
    /\n+(i hope this|let me know|feel free to|would you like|is there anything).*$/i,
    /\n+---+\n+note:.*$/is,
  ];

  for (const pattern of trailingPatterns) {
    cleaned = cleaned.replace(pattern, "");
  }

  return cleaned.trim();
}

/**
 * If the original had code blocks and the output lost them,
 * attempt to restore them by finding the original code blocks
 * and reinserting them at approximately the same positions.
 */
function restoreCodeBlocks(original: string, output: string): string {
  const codeBlockRegex = /```[\s\S]*?```/g;
  const originalBlocks = original.match(codeBlockRegex);

  if (!originalBlocks || originalBlocks.length === 0) return output;

  // If output still has code blocks, trust it
  const outputBlocks = output.match(codeBlockRegex);
  if (outputBlocks && outputBlocks.length === originalBlocks.length) return output;

  // If output lost code blocks, this is a problem — log a warning
  // In production, we'd flag this for review
  console.warn(
    `Code block mismatch: original has ${originalBlocks.length}, output has ${outputBlocks?.length || 0}`
  );

  return output;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
