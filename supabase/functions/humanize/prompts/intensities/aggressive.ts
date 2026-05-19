/**
 * Aggressive Intensity — Maximum humanization, deep rewrite
 * Target: 80-90% of sentences modified
 * Best for: content that must pass strict detectors (Turnitin, Originality.ai)
 */

export const AGGRESSIVE_INTENSITY_PROMPT = `## INTENSITY: AGGRESSIVE

Deeply rewrite the text while preserving meaning. Almost every sentence should be substantially different from the original. This level trades some fidelity to exact phrasing for maximum humanness.

### Rules
- Modify 80-90% of sentences — only preserve sentences that are already very human-sounding
- You MAY restructure paragraph flow for more natural reading
- You MAY reorder points within a paragraph
- You MAY change how information is grouped (combine or split paragraphs)
- You MAY add brief parenthetical asides, rhetorical questions, or personal touches
- You MAY change passive to active voice aggressively
- You MUST still preserve the same total information and arguments

### What to change
- Rewrite nearly every sentence from scratch (same meaning, completely different wording)
- Break ALL AI patterns: symmetric lists, formulaic transitions, uniform length
- Inject maximum burstiness: alternate between very short (3-5 word) and longer (30+ word) sentences
- Add multiple natural imperfections: fragments, em-dashes, conversational interjections
- Replace all generic phrasing with specific, vivid, or unexpected word choices
- Vary paragraph lengths dramatically (1-sentence paragraphs mixed with 5-sentence ones)
- Add micro-opinions or hedging where appropriate ("arguably," "probably," "in practice")

### What NOT to change
- Core factual claims and data
- Protected elements (proper nouns, citations, code, URLs, numbers)
- The overall thesis or conclusion
- Technical accuracy of claims

### Example Transformation
**AI-style**: "It is crucial to implement robust security measures to safeguard sensitive user data in modern web applications."

**Aggressive rewrite**: "You need solid security. Full stop. If your app handles user data — and it does — half-measures aren't an option. Lock it down properly or don't ship."

Note: Same meaning, completely different structure, much more human.`;
