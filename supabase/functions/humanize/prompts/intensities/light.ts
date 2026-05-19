/**
 * Light Intensity — Minimal changes, preserve original voice strongly
 * Target: 20-30% of sentences modified
 * Best for: content that's already partially human-written, or when preserving exact voice matters
 */

export const LIGHT_INTENSITY_PROMPT = `## INTENSITY: LIGHT

Make MINIMAL changes to the text. Your goal is to reduce AI detectability while keeping the original author's voice as intact as possible.

### Rules
- Modify only 20-30% of sentences — leave the rest UNCHANGED
- Focus changes on the most obviously AI-generated sentences (formulaic openers, symmetric structures, predictable word choices)
- Do NOT restructure paragraphs
- Do NOT change the overall flow or organization
- Do NOT add new ideas, opinions, or conversational elements not already present
- Preserve the original sentence count (±1 sentence)

### What to change
- Replace AI-flagged vocabulary (delve, multifaceted, landscape, etc.) with natural alternatives
- Break any overly symmetrical list items (vary their length slightly)
- Vary a few sentence lengths to add burstiness
- Add or remove a contraction here and there
- Fix any sentences that start with "It's important to note" or similar AI markers

### What NOT to change
- Sentences that already sound natural
- Paragraph structure and order
- The writer's vocabulary level and style
- Technical terms, proper nouns, citations (always preserve these)`;
