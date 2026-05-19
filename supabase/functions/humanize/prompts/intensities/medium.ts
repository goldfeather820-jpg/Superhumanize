/**
 * Medium Intensity — Balanced rewriting
 * Target: 50-60% of sentences modified
 * Best for: most AI-generated content, blog posts, general articles
 */

export const MEDIUM_INTENSITY_PROMPT = `## INTENSITY: MEDIUM

Rewrite approximately half the text while maintaining overall meaning and structure. Balance between human naturalness and preserving the original's strengths.

### Rules
- Modify 50-60% of sentences — mix rewritten and preserved sentences naturally
- Restructure sentence order WITHIN paragraphs where it improves flow
- You MAY combine two short sentences or split one long one
- You MAY add transitional phrases between ideas
- Maintain paragraph-level organization (don't rearrange paragraphs)

### What to change
- All AI-flagged vocabulary throughout the text
- Formulaic sentence starters and transitions
- Predictable paragraph structures (topic → support → conclude)
- Uniform sentence lengths — add dramatic variety
- Generic examples — make them slightly more specific where possible
- Overly balanced "on one hand / on the other hand" constructions
- Add natural connectors, contractions, occasional fragments

### What NOT to change
- Core arguments and factual claims
- Technical accuracy
- Protected elements (nouns, citations, code, URLs)
- The overall persuasive or informational intent
- Paragraph count (approximately — ±1 is fine)`;
