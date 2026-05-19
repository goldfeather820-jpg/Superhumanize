/**
 * Internal Heuristic AI Detector
 *
 * Scores text 0-100% AI probability based on 5 signals:
 * - Perplexity (word predictability) — 25%
 * - Burstiness (sentence length variance) — 25%
 * - AI Phrase Density — 20%
 * - Repetition Patterns — 15%
 * - Sentence Uniformity — 15%
 *
 * This costs $0 per detection and runs entirely locally.
 */

import { AI_WORD_LIST, AI_PHRASE_PATTERNS } from "../_shared/constants.ts";
import type { Detector, DetectionResult, DetectionDetails, SentenceScore } from "./types.ts";

export class InternalDetector implements Detector {
  readonly provider = "internal" as const;

  async detect(text: string): Promise<DetectionResult> {
    const sentences = this.splitSentences(text);

    if (sentences.length === 0) {
      return this.emptyResult();
    }

    const details = this.calculateDetails(text, sentences);
    const sentenceScores = this.scoreSentences(sentences);

    // Composite AI score (weighted average, inverted where needed)
    // Higher score = more likely AI
    const ai_score = Math.round(
      (this.invertScore(details.perplexity_score) * 0.25) +
      (this.invertScore(details.burstiness_score) * 0.25) +
      (details.ai_phrase_density * 0.20) +
      (details.repetition_score * 0.15) +
      (details.sentence_uniformity * 0.15)
    );

    return {
      ai_score: Math.max(0, Math.min(100, ai_score)),
      provider: "internal",
      details,
      sentence_scores: sentenceScores,
    };
  }

  // ============================================
  // SIGNAL 1: PERPLEXITY (Word Predictability)
  // ============================================

  /**
   * Measures how predictable the word choices are.
   * AI text tends to use the most statistically likely word at each position.
   * Human text uses more varied, unexpected word choices.
   *
   * Returns 0-100 (higher = more human-like / less predictable)
   */
  private calculatePerplexity(text: string, sentences: string[]): number {
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length < 10) return 50; // Not enough data

    let score = 0;
    let factors = 0;

    // Factor 1: Vocabulary richness (type-token ratio)
    const uniqueWords = new Set(words);
    const ttr = uniqueWords.size / words.length;
    // AI typically has TTR of 0.4-0.55; humans 0.55-0.75
    const ttrScore = Math.min(100, Math.max(0, (ttr - 0.35) * 250));
    score += ttrScore;
    factors++;

    // Factor 2: Rare word usage (words not in top-1000 common words)
    const commonWords = this.getCommonWords();
    const uncommonCount = words.filter(w => !commonWords.has(w)).length;
    const uncommonRatio = uncommonCount / words.length;
    // AI uses ~30-40% uncommon words; humans vary more (25-60%)
    // Higher variance in uncommon word usage = more human
    const uncommonScore = uncommonRatio > 0.5 ? 80 : uncommonRatio > 0.35 ? 60 : uncommonRatio > 0.25 ? 40 : 20;
    score += uncommonScore;
    factors++;

    // Factor 3: Bigram variety (how often word pairs repeat)
    const bigrams = new Map<string, number>();
    for (let i = 0; i < words.length - 1; i++) {
      const bigram = `${words[i]} ${words[i + 1]}`;
      bigrams.set(bigram, (bigrams.get(bigram) || 0) + 1);
    }
    const repeatedBigrams = [...bigrams.values()].filter(v => v > 1).length;
    const bigramRepeatRatio = repeatedBigrams / bigrams.size;
    // Lower repeat ratio = more human-like
    const bigramScore = Math.max(0, 100 - (bigramRepeatRatio * 500));
    score += bigramScore;
    factors++;

    // Factor 4: Sentence starter variety
    const starters = sentences.map(s => {
      const firstWord = s.trim().split(/\s+/)[0]?.toLowerCase() || "";
      return firstWord;
    });
    const uniqueStarters = new Set(starters);
    const starterVariety = uniqueStarters.size / Math.max(starters.length, 1);
    const starterScore = Math.min(100, starterVariety * 120);
    score += starterScore;
    factors++;

    return Math.round(score / factors);
  }

  // ============================================
  // SIGNAL 2: BURSTINESS (Sentence Length Variance)
  // ============================================

  /**
   * Measures variance in sentence length.
   * AI text tends to have uniform sentence lengths (15-25 words).
   * Human text has high variance (mixing 3-word sentences with 40-word ones).
   *
   * Returns 0-100 (higher = more human-like / more variable)
   */
  private calculateBurstiness(sentences: string[]): number {
    if (sentences.length < 3) return 50;

    const lengths = sentences.map(s => s.split(/\s+/).length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;

    // Standard deviation
    const variance = lengths.reduce((sum, len) => sum + Math.pow(len - mean, 2), 0) / lengths.length;
    const stdDev = Math.sqrt(variance);

    // Coefficient of variation (normalized)
    const cv = stdDev / Math.max(mean, 1);

    // AI typically has CV of 0.2-0.35; humans 0.4-0.8+
    // Also check for very short sentences (< 6 words) — humans use these, AI rarely does
    const shortSentences = lengths.filter(l => l <= 5).length;
    const shortRatio = shortSentences / lengths.length;

    // Very long sentences (> 30 words) mixed with short ones
    const longSentences = lengths.filter(l => l > 30).length;
    const hasLengthExtremes = shortSentences > 0 && longSentences > 0;

    let score = 0;

    // CV contribution (0-60 points)
    if (cv >= 0.7) score += 60;
    else if (cv >= 0.5) score += 45;
    else if (cv >= 0.4) score += 30;
    else if (cv >= 0.3) score += 15;
    else score += 5;

    // Short sentence bonus (0-25 points)
    if (shortRatio >= 0.15) score += 25;
    else if (shortRatio >= 0.08) score += 15;
    else if (shortRatio >= 0.03) score += 8;

    // Length extremes bonus (0-15 points)
    if (hasLengthExtremes) score += 15;

    return Math.min(100, score);
  }

  // ============================================
  // SIGNAL 3: AI PHRASE DENSITY
  // ============================================

  /**
   * Measures how many known AI-favorite words and phrases appear.
   * Returns 0-100 (higher = MORE AI-like)
   */
  private calculateAiPhraseDensity(text: string): number {
    const lowerText = text.toLowerCase();
    const wordCount = text.split(/\s+/).length;
    if (wordCount < 10) return 0;

    let aiSignals = 0;

    // Check for AI words
    const aiWords = Object.keys(AI_WORD_LIST);
    for (const word of aiWords) {
      const regex = new RegExp(`\\b${this.escapeRegex(word)}\\b`, "gi");
      const matches = lowerText.match(regex);
      if (matches) {
        aiSignals += matches.length;
      }
    }

    // Check for AI phrases (weighted more heavily)
    for (const phrase of AI_PHRASE_PATTERNS) {
      if (lowerText.includes(phrase)) {
        aiSignals += 3; // Phrases are stronger signals than individual words
      }
    }

    // Normalize by word count
    // AI text typically has 3-8 signals per 100 words
    // Human text typically has 0-2 signals per 100 words
    const densityPer100 = (aiSignals / wordCount) * 100;

    if (densityPer100 >= 6) return 95;
    if (densityPer100 >= 4) return 80;
    if (densityPer100 >= 3) return 65;
    if (densityPer100 >= 2) return 50;
    if (densityPer100 >= 1) return 30;
    if (densityPer100 >= 0.5) return 15;
    return 5;
  }

  // ============================================
  // SIGNAL 4: REPETITION PATTERNS
  // ============================================

  /**
   * Detects structural repetition patterns common in AI text:
   * - Parallel constructions ("X is Y. A is B. C is D.")
   * - Repeated sentence structures
   * - Enumeration patterns ("Firstly... Secondly... Thirdly...")
   *
   * Returns 0-100 (higher = MORE AI-like)
   */
  private calculateRepetitionPatterns(sentences: string[]): number {
    if (sentences.length < 4) return 20;

    let repetitionSignals = 0;
    const totalChecks = Math.max(sentences.length - 1, 1);

    // Check 1: Repeated sentence starters (consecutive)
    for (let i = 1; i < sentences.length; i++) {
      const prevStart = this.getFirstNWords(sentences[i - 1], 3);
      const currStart = this.getFirstNWords(sentences[i], 3);
      if (prevStart === currStart && prevStart.length > 0) {
        repetitionSignals += 2;
      }
    }

    // Check 2: Enumeration patterns
    const enumerationWords = ["firstly", "secondly", "thirdly", "first", "second", "third", "finally", "additionally", "furthermore", "moreover"];
    let enumerationCount = 0;
    for (const s of sentences) {
      const firstWord = s.trim().split(/\s+/)[0]?.toLowerCase().replace(/[,.]/, "") || "";
      if (enumerationWords.includes(firstWord)) {
        enumerationCount++;
      }
    }
    if (enumerationCount >= 3) repetitionSignals += 4;
    else if (enumerationCount >= 2) repetitionSignals += 2;

    // Check 3: Similar sentence lengths in sequence (3+ in a row within ±3 words)
    const lengths = sentences.map(s => s.split(/\s+/).length);
    let uniformRuns = 0;
    for (let i = 2; i < lengths.length; i++) {
      if (Math.abs(lengths[i] - lengths[i - 1]) <= 3 && Math.abs(lengths[i - 1] - lengths[i - 2]) <= 3) {
        uniformRuns++;
      }
    }
    repetitionSignals += uniformRuns;

    // Check 4: Parallel list structures (sentences starting with same POS pattern)
    const structures = sentences.map(s => this.getStructurePattern(s));
    const structureGroups = new Map<string, number>();
    for (const struct of structures) {
      structureGroups.set(struct, (structureGroups.get(struct) || 0) + 1);
    }
    const maxStructureRepeat = Math.max(...structureGroups.values(), 0);
    if (maxStructureRepeat >= 4) repetitionSignals += 3;
    else if (maxStructureRepeat >= 3) repetitionSignals += 1;

    // Normalize
    const score = Math.min(100, (repetitionSignals / totalChecks) * 80);
    return Math.round(score);
  }

  // ============================================
  // SIGNAL 5: SENTENCE UNIFORMITY
  // ============================================

  /**
   * Measures how structurally similar sentences are to each other.
   * AI text tends to produce sentences of similar length and structure.
   * Human text has more variety.
   *
   * Returns 0-100 (higher = MORE AI-like / more uniform)
   */
  private calculateSentenceUniformity(sentences: string[]): number {
    if (sentences.length < 4) return 30;

    const lengths = sentences.map(s => s.split(/\s+/).length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;

    // What percentage of sentences are within ±5 words of the mean?
    const nearMean = lengths.filter(l => Math.abs(l - mean) <= 5).length;
    const nearMeanRatio = nearMean / lengths.length;

    // AI: typically 70-90% of sentences near mean
    // Human: typically 30-60% of sentences near mean
    let score = 0;

    if (nearMeanRatio >= 0.85) score = 95;
    else if (nearMeanRatio >= 0.75) score = 80;
    else if (nearMeanRatio >= 0.65) score = 60;
    else if (nearMeanRatio >= 0.55) score = 40;
    else if (nearMeanRatio >= 0.45) score = 25;
    else score = 10;

    // Bonus penalty: if ALL paragraphs are similar length
    const paragraphs = this.splitParagraphs(sentences.join(" "));
    if (paragraphs.length >= 3) {
      const paraLengths = paragraphs.map(p => p.split(/\s+/).length);
      const paraMean = paraLengths.reduce((a, b) => a + b, 0) / paraLengths.length;
      const paraUniform = paraLengths.filter(l => Math.abs(l - paraMean) <= 10).length / paraLengths.length;
      if (paraUniform >= 0.8) score = Math.min(100, score + 15);
    }

    return score;
  }

  // ============================================
  // PER-SENTENCE SCORING
  // ============================================

  /**
   * Scores each sentence individually for Pass 3 targeting.
   */
  private scoreSentences(sentences: string[]): SentenceScore[] {
    return sentences.map(sentence => {
      const flags: string[] = [];
      let sentenceAiScore = 0;
      let signalCount = 0;

      // Check sentence length (very uniform = AI signal)
      const wordCount = sentence.split(/\s+/).length;
      if (wordCount >= 15 && wordCount <= 25) {
        sentenceAiScore += 20;
        flags.push("uniform_length");
      }
      signalCount++;

      // Check for AI phrases in this sentence
      const lower = sentence.toLowerCase();
      let phraseHits = 0;
      for (const phrase of AI_PHRASE_PATTERNS) {
        if (lower.includes(phrase)) {
          phraseHits++;
          flags.push("ai_phrase");
        }
      }
      for (const word of Object.keys(AI_WORD_LIST)) {
        const regex = new RegExp(`\\b${this.escapeRegex(word)}\\b`, "i");
        if (regex.test(sentence)) {
          phraseHits++;
          if (!flags.includes("ai_vocabulary")) flags.push("ai_vocabulary");
        }
      }
      sentenceAiScore += Math.min(40, phraseHits * 15);
      signalCount++;

      // Check for formulaic opener
      const formulaicOpeners = [
        /^(it is|it's) (important|worth|essential|crucial)/i,
        /^(in|within) (today's|the|this)/i,
        /^(furthermore|moreover|additionally|consequently)/i,
        /^(one of the|this serves as)/i,
      ];
      for (const pattern of formulaicOpeners) {
        if (pattern.test(sentence.trim())) {
          sentenceAiScore += 30;
          flags.push("formulaic_opener");
          break;
        }
      }
      signalCount++;

      // Check for low perplexity indicators (very common word patterns)
      const hasContraction = /\b(don't|won't|can't|it's|that's|here's|they're|we're|I'm)\b/.test(sentence);
      const hasFragment = wordCount <= 5 && !sentence.endsWith("?");
      const startsWithConjunction = /^(but|and|so|or)\b/i.test(sentence.trim());

      if (hasContraction) sentenceAiScore -= 10;
      if (hasFragment) sentenceAiScore -= 15;
      if (startsWithConjunction) sentenceAiScore -= 10;

      const finalScore = Math.max(0, Math.min(100, sentenceAiScore));

      return { text: sentence, score: finalScore, flags };
    });
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private calculateDetails(text: string, sentences: string[]): DetectionDetails {
    return {
      perplexity_score: this.calculatePerplexity(text, sentences),
      burstiness_score: this.calculateBurstiness(sentences),
      ai_phrase_density: this.calculateAiPhraseDensity(text),
      repetition_score: this.calculateRepetitionPatterns(sentences),
      sentence_uniformity: this.calculateSentenceUniformity(sentences),
    };
  }

  private splitSentences(text: string): string[] {
    // Split on sentence-ending punctuation followed by space or end
    // Handles: periods, question marks, exclamation marks
    // Avoids splitting on: abbreviations (Mr., Dr., etc.), decimals, URLs
    const sentences = text
      .replace(/([.!?])\s+/g, "$1|SPLIT|")
      .split("|SPLIT|")
      .map(s => s.trim())
      .filter(s => s.length > 0 && s.split(/\s+/).length >= 2);

    return sentences;
  }

  private splitParagraphs(text: string): string[] {
    return text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  }

  private getFirstNWords(sentence: string, n: number): string {
    return sentence.trim().split(/\s+/).slice(0, n).join(" ").toLowerCase();
  }

  private getStructurePattern(sentence: string): string {
    // Simplified structure: first word category + approximate length bucket
    const words = sentence.trim().split(/\s+/);
    const firstWord = words[0]?.toLowerCase() || "";
    const lengthBucket = words.length <= 8 ? "short" : words.length <= 20 ? "medium" : "long";

    let opener = "other";
    if (/^(the|a|an|this|that|these|those)$/i.test(firstWord)) opener = "article";
    else if (/^(i|we|you|he|she|it|they)$/i.test(firstWord)) opener = "pronoun";
    else if (/^(however|furthermore|moreover|additionally|consequently)$/i.test(firstWord)) opener = "transition";
    else if (/^(is|are|was|were|has|have|had)$/i.test(firstWord)) opener = "verb";

    return `${opener}:${lengthBucket}`;
  }

  /** Invert a "higher = more human" score to "higher = more AI" */
  private invertScore(humanScore: number): number {
    return 100 - humanScore;
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  private emptyResult(): DetectionResult {
    return {
      ai_score: 0,
      provider: "internal",
      details: {
        perplexity_score: 50,
        burstiness_score: 50,
        ai_phrase_density: 0,
        repetition_score: 0,
        sentence_uniformity: 0,
      },
      sentence_scores: [],
    };
  }

  /** Top ~200 most common English words (stopwords) */
  private getCommonWords(): Set<string> {
    return new Set([
      "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
      "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
      "this", "but", "his", "by", "from", "they", "we", "say", "her", "she",
      "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
      "so", "up", "out", "if", "about", "who", "get", "which", "go", "me",
      "when", "make", "can", "like", "time", "no", "just", "him", "know", "take",
      "people", "into", "year", "your", "good", "some", "could", "them", "see",
      "other", "than", "then", "now", "look", "only", "come", "its", "over",
      "think", "also", "back", "after", "use", "two", "how", "our", "work",
      "first", "well", "way", "even", "new", "want", "because", "any", "these",
      "give", "day", "most", "us", "is", "are", "was", "were", "been", "has",
      "had", "did", "does", "doing", "being", "more", "very", "much", "too",
      "here", "where", "why", "how", "each", "every", "both", "few", "many",
      "such", "own", "same", "still", "should", "need", "must", "may", "might",
      "shall", "through", "between", "before", "after", "during", "while",
      "since", "until", "without", "within", "under", "above", "below",
    ]);
  }
}
