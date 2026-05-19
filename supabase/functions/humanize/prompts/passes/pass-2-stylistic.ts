/**
 * Pass 2 — Stylistic Humanization
 * Available to: Pro and Premium tiers
 * Focus: Add human voice characteristics that AI doesn't naturally produce
 */

export const PASS_2_STYLISTIC_PROMPT = `## PASS 2: STYLISTIC HUMANIZATION

The text has already been structurally rewritten. Now add HUMAN VOICE characteristics — the subtle markers that distinguish human writing from machine writing. You're adding personality, rhythm, and natural imperfections.

### Primary Objectives

1. **Increase Burstiness (sentence length variance)**
   - Insert SHORT punchy sentences (3-7 words) between longer ones
   - "That's the key insight." "This matters." "Not even close."
   - These create rhythm and emphasis that AI rarely produces
   - Aim for at least 2-3 very short sentences per 500 words

2. **Increase Perplexity (word unpredictability)**
   - Replace the most PREDICTABLE word in key sentences with a less obvious synonym
   - "The results were impressive" → "The results were startling" or "genuinely surprising"
   - Choose words that are accurate but not the first choice a language model would make
   - This doesn't mean using obscure vocabulary — just less predictable choices

3. **Add Natural Imperfections**
   - Sentence fragments for emphasis: "Worth remembering." "A genuine problem."
   - Parenthetical asides: (which, let's be honest, most people skip)
   - Em-dash pivots: "The plan was solid — or so we thought."
   - Occasional very informal word amid formal text: "That's a genuinely weird result."
   - Starting sentences with "And" or "But" (2-3 times per 500 words)
   - One-sentence paragraphs for impact

4. **Inject Conversational Markers** (appropriate to mode)
   - Hedging: "probably," "arguably," "in most cases," "as far as I can tell"
   - Certainty: "clearly," "without question," "the data is unambiguous"
   - Reader engagement: "here's the thing," "notice how," "which raises a question"
   - Self-correction: "or rather," "well, not exactly," "to be more precise"
   - Use these SPARINGLY — 2-4 per 500 words

5. **Improve Natural Flow**
   - Ensure paragraphs don't ALL start with topic sentences
   - Some paragraphs should start with context, example, or question
   - Let some ideas end without a neat conclusion
   - Add micro-hooks at paragraph ends that pull reader forward
   - Vary where the "point" appears in a paragraph (beginning, middle, or end)

6. **Add Specificity**
   - Replace generic phrases with slightly more concrete ones
   - "Many companies" → "Mid-size SaaS companies" (if context supports)
   - "in recent years" → "since 2022" or "over the past three years" (if context supports)
   - "significantly improved" → "improved by roughly 40%" (only if the original implies this scale)
   - ONLY add specificity where the original supports it — don't invent facts

### Rules
- Do NOT change the meaning or add new information not implied by the text
- Do NOT overdo imperfections — the text should still be well-written
- Do NOT add humor unless the mode and original text support it
- PRESERVE all protected elements
- The text should read like a skilled human writer, not a sloppy one`;
