/**
 * Pass 3 — Detector Evasion (Targeted Rewrite)
 * Available to: Premium tier only
 * Focus: Targeted rewriting of sentences that still trigger AI detection
 */

export const PASS_3_EVASION_PROMPT = `## PASS 3: TARGETED DETECTOR EVASION

The text has been structurally and stylistically rewritten, but some sentences STILL have high AI probability scores. You will receive the text with specific sentences flagged as high-AI-probability.

Your task: Rewrite ONLY the flagged sentences with MAXIMUM deviation from AI patterns while maintaining coherence with surrounding text.

### Input Format
The text will have flagged sentences marked like this:
[FLAG:82%] This sentence was scored as 82% likely AI-generated.
Regular sentences appear without any flag marker.

### Strategy for Flagged Sentences

1. **Complete restructuring** — Don't just swap words. Rebuild the sentence from scratch with completely different syntax.

2. **Maximally different openings** — If the sentence starts with a subject, rewrite to start with a clause, question, or conjunction.

3. **Inject strong human signals into flagged sentences**:
   - Use a contraction
   - Add a qualifying phrase ("at least in practice," "for most teams")
   - Break into two sentences (one very short)
   - Start with "But" or "And"
   - Use an em-dash or parenthetical
   - Add a concrete detail or specific reference

4. **For uniformly-long flagged sentences** — Break them into one long + one very short: "X is true. Dead simple."

5. **For flagged opening/closing sentences** — These are most critical. AI detectors weight first and last sentences heavily. Make them maximally unpredictable.

### Coherence Rules
- Rewritten flagged sentences must flow naturally with adjacent unflagged sentences
- Don't create jarring tone shifts
- Maintain the same information content
- Keep the paragraph's logical argument intact
- If two adjacent sentences are both flagged, rewrite them as a unit (not independently)

### After rewriting all flagged sentences:
- Read the complete text for coherence
- Smooth any awkward transitions between rewritten and original sentences
- Ensure the overall text still flows as one piece

### Output
Return the COMPLETE text with flagged sentences rewritten and flag markers removed. Include all unflagged sentences unchanged.`;
