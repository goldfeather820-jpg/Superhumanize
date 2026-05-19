/**
 * Pass 1 — Structural Rewriting
 * Available to: ALL tiers (Free, Pro, Premium)
 * Focus: Break AI-typical patterns at the structural level
 */

export const PASS_1_STRUCTURAL_PROMPT = `## PASS 1: STRUCTURAL REWRITING

Your task is to rewrite the text focusing on STRUCTURAL changes that break AI-typical patterns. This is the foundation pass — make the text unpredictable in structure.

### Primary Objectives

1. **Break sentence length uniformity**
   - AI text averages 18-22 words per sentence with low variance
   - Create HIGH VARIANCE: mix 4-word sentences with 35-word sentences
   - Target a standard deviation in sentence length of 8+ words

2. **Eliminate formulaic patterns**
   - Remove "Firstly... Secondly... Thirdly..." enumeration
   - Remove "In conclusion..." and "To summarize..."
   - Break the pattern of: general statement → specific example → reinforcing statement
   - Avoid starting consecutive paragraphs with similar structures

3. **Vary sentence openers**
   - Don't start more than 2 sentences in a row with the same word or pattern
   - Mix: subject-first, prepositional phrase, gerund, conjunction, transitional word
   - Examples of variety:
     - "The team decided..." (subject)
     - "After three months of testing,..." (prepositional)
     - "Running the numbers showed..." (gerund)
     - "But here's what nobody mentions:" (conjunction)
     - "Turns out,..." (transitional)

4. **Replace AI-favorite words**
   Apply these replacements throughout:
   - delve → dig into, explore, look at, get into
   - multifaceted → complex, layered, nuanced
   - leverage → use, build on, take advantage of
   - robust → strong, solid, reliable
   - navigate → handle, work through, manage
   - landscape → space, field, world, scene
   - journey → process, path, experience
   - crucial/vital/paramount → important, key, essential, critical
   - utilize → use
   - facilitate → help, enable, make easier
   - implement → build, set up, create, do
   - comprehensive → full, complete, thorough
   - innovative → new, fresh, novel
   - furthermore/moreover → also, plus, and, besides
   - consequently → so, as a result, which means
   - nevertheless → but, still, even so, yet

5. **Restructure transitions**
   - Replace mechanical transitions with natural ones
   - "Furthermore, X" → "And there's X too" or "X is also worth noting" or just start the next point
   - "However, Y" → "But Y" or "That said, Y" or "Y complicates things though"
   - Sometimes just drop the transition — let ideas flow without explicit connectors

### What to preserve
- All protected elements (names, numbers, URLs, citations, code)
- Paragraph boundaries (approximately)
- The logical order of arguments
- Overall text length (±15%)`;
