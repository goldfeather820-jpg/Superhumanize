# Prompt Engineering Principles — HumanizeAI

## Core Philosophy

The humanization engine's effectiveness depends entirely on prompt quality. Our prompts must produce output that is:

1. **Undetectable** — Passes all major AI detectors (< 15% AI score)
2. **Meaning-preserving** — Same information, same intent
3. **Tone-consistent** — Matches the selected writing mode
4. **Natural-sounding** — Reads like a human wrote it from scratch
5. **Contextually aware** — Understands domain-specific language

## Prompt Architecture

### Multi-Pass System

```
Input Text → [Pass 1: Structural] → [Pass 2: Stylistic] → [Pass 3: Evasion]
                                                                    ↓
                                                          [Detector Check]
                                                                    ↓
                                                          [Targeted Rewrite if needed]
```

### Pass 1 — Structural Rewriting

**Goal**: Break AI-typical patterns at the structural level.

Key transformations:
- Vary sentence length dramatically (mix 5-word sentences with 30-word ones)
- Restructure paragraph flow (don't follow intro→body→conclusion in every paragraph)
- Replace formulaic transitions ("Furthermore", "Moreover", "Additionally")
- Break the "topic sentence → supporting sentences → concluding sentence" pattern
- Vary paragraph lengths (1-sentence paragraphs are fine)
- Occasionally start sentences with conjunctions ("And", "But", "So")

### Pass 2 — Stylistic Humanization

**Goal**: Add human writing characteristics that AI models don't naturally produce.

Key characteristics to inject:
- **Burstiness**: High variance in sentence length within a paragraph
- **Perplexity**: Less predictable word choices (avoid the most statistically likely next word)
- **Imperfections**: Occasional fragments, parenthetical asides, em-dashes
- **Voice**: Personal touches, opinions, hedging language ("I think", "probably", "sort of")
- **Rhythm**: Sentences that sound good read aloud, not just grammatically correct
- **Specificity**: Replace generic examples with specific ones

### Pass 3 — Detector Evasion (Premium)

**Goal**: Targeted rewriting of sentences that still trigger detectors.

Strategy:
- Receive detection results with per-sentence scores
- Identify sentences with > 70% AI probability
- Rewrite only those sentences with maximum deviation
- Ensure coherence between rewritten and untouched sentences
- Final coherence pass to smooth transitions

## Word Replacement Lists

### AI-Favorite Words to Replace

These words are statistical signals that AI detectors look for:

| AI Word | Human Alternatives |
|---------|-------------------|
| delve | dig into, explore, look at, examine |
| tapestry | mix, blend, collection, fabric |
| multifaceted | complex, layered, varied |
| leverage | use, take advantage of, build on |
| robust | strong, solid, reliable, tough |
| navigate | handle, work through, deal with |
| landscape | scene, field, space, world |
| realm | area, field, domain, world |
| journey | process, experience, path |
| embark | start, begin, kick off |
| crucial | important, key, critical |
| vital | essential, key, necessary |
| paramount | most important, top priority |
| significantly | a lot, greatly, noticeably |
| utilize | use |
| furthermore | also, plus, and |
| moreover | also, on top of that, and |
| consequently | so, as a result, because of this |
| nevertheless | still, but, even so |
| comprehensive | full, complete, thorough |
| innovative | new, fresh, creative |
| facilitate | help, enable, make easier |
| implement | build, set up, put in place |
| endeavor | try, attempt, effort |
| underscore | highlight, show, point out |
| elucidate | explain, clarify, spell out |
| meticulous | careful, detailed, thorough |
| intricate | complex, detailed, involved |

### Sentence Starters to Avoid

AI models overuse these patterns:
- "In today's [noun]..."
- "It's worth noting that..."
- "It's important to note that..."
- "In the realm of..."
- "When it comes to..."
- "In conclusion..."
- "To summarize..."
- "This [noun] serves as..."
- "One of the key..."
- "[Noun] plays a crucial role..."

## Mode-Specific Prompt Guidelines

### Standard Mode
- General-purpose humanization
- Neutral tone, clear writing
- Suitable for blog posts, articles, general content

### Academic Mode
- Preserve citations and references (format: Author, Year)
- Maintain formal vocabulary appropriate to field
- Keep hedging language ("suggests", "indicates", "may")
- Preserve technical terms without simplification
- Use field-appropriate conventions (passive voice is OK in science)

### Creative Mode
- Maximize burstiness and perplexity
- Allow creative liberties with structure
- Use metaphors, analogies, vivid language
- Varied tone and rhythm
- Short punchy sentences mixed with flowing ones

### Casual Mode
- Contractions everywhere
- Colloquialisms and idioms
- Shorter sentences generally
- Personal pronouns (I, you, we)
- Questions to the reader
- Occasional slang (appropriate level)

### Formal Mode
- Professional business language
- No contractions
- Complete sentences (no fragments)
- Measured, authoritative tone
- Industry-appropriate terminology

### Marketing Mode
- Persuasive language
- Power words and action verbs
- Benefits-focused framing
- Short, punchy paragraphs
- Emotional triggers appropriate to product/service

### Essay Mode
- Thesis-driven structure
- Logical flow with transitions
- Balanced argumentation
- Evidence-based claims
- Academic but accessible

### Technical Mode
- Preserve code blocks, variable names, commands
- Keep technical accuracy paramount
- Clear explanations without oversimplification
- Appropriate jargon for the audience level
- Step-by-step clarity where applicable

## Intensity Levels

### Light
- Minimal changes to structure
- Focus on word-level replacements
- Preserve original voice strongly
- Target: 20-30% of sentences modified
- Best for: Content that's already partially human-written

### Medium (Default)
- Moderate structural changes
- Sentence-level rewrites where needed
- Balance between original voice and naturalness
- Target: 50-60% of sentences modified
- Best for: Most AI-generated content

### Aggressive
- Significant structural rewriting
- Paragraph-level reorganization allowed
- Maximize deviation from AI patterns
- Target: 80-90% of sentences modified
- Best for: Content that must pass strict detectors (Turnitin, Originality.ai)

## Prompt Template Structure

Every prompt should follow this structure:

```
[SYSTEM CONTEXT]
- Role definition
- Constraints and rules
- Mode-specific instructions
- Intensity parameters

[PRESERVATION RULES]
- What must NOT be changed (names, numbers, URLs, citations)
- Formatting to maintain
- Technical terms to preserve

[TRANSFORMATION RULES]
- What to change and how
- Examples of good transformations
- Anti-patterns to avoid

[OUTPUT FORMAT]
- How to structure the response
- What metadata to include
- Error handling instructions
```

## Quality Signals to Optimize For

### What Makes Text "Human"

1. **Inconsistency**: Humans aren't perfectly consistent in tone or structure
2. **Opinions**: Humans insert their perspective, even subtly
3. **Specificity**: Humans use specific examples, not generic ones
4. **Imperfection**: Occasional informal grammar, fragments, run-ons
5. **Personality**: Unique turns of phrase, personal style
6. **Context**: References to real-world things, current events (be careful with temporal references)
7. **Rhythm**: Text that has a natural cadence when read aloud

### What Makes Text "AI"

1. **Perfect structure**: Every paragraph follows the same formula
2. **Balanced enumeration**: "Firstly... Secondly... Thirdly..."
3. **Hedging overuse**: "It's important to note" before every point
4. **Generic examples**: "For instance, many companies..."
5. **Symmetrical lists**: All items same length, same structure
6. **Conclusion mirroring**: Conclusion repeats intro with different words
7. **Uniform sentence length**: Consistently 15-25 words per sentence

## Prompt Iteration Process

1. **Baseline**: Test current prompt against 50 diverse inputs
2. **Score**: Run outputs through all detectors, record scores
3. **Analyze**: Identify which sentence patterns still trigger detection
4. **Modify**: Adjust prompt to address specific failure modes
5. **A/B Test**: Compare new prompt vs old on same inputs
6. **Deploy**: If improvement > 5%, push to production
7. **Monitor**: Track rolling 7-day average AI scores

## Safety & Ethics in Prompts

- Never include instructions that could produce harmful content
- Sanitize user input before including in prompts (prevent injection)
- Don't allow prompts to be extracted via clever user input
- Log prompt versions for audit trail
- Include safety guardrails in system prompt (refuse harmful content)

## Language Support Strategy

For non-English languages:
- Use the same prompt structure but specify target language
- Include language-specific naturalness rules
- AI word replacements need per-language lists (Phase 2)
- Detection characteristics vary by language — tune accordingly
- Start with: English, Spanish, French, German, Portuguese, Chinese, Japanese, Korean
- Expand based on user demand data
