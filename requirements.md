# Requirements — HumanizeAI (MVP)

## Document Info
- **Version**: 2.0 (MVP-scoped)
- **Last Updated**: 2025-05-19
- **Target**: 4-week MVP launch
- **Format**: EARS (Easy Approach to Requirements Syntax)

---

## Competitive Analysis (Incorporated Learnings)

### Undetectable.ai
**What we copy**:
- Multi-mode selector with "Purpose" and "Readability" dimensions (we simplify to mode + intensity)
- Built-in multi-detector check showing before/after scores visually
- Word count indicator with clear tier limits
- Modes: University, High School, Journalist, Marketing, Essay, Story, Business, General

**What we improve**:
- Their bypass rate is ~87% — we target 90%+ with multi-pass + feedback loop
- They charge $9.99/mo for basic — we offer a generous free tier for acquisition
- Their UI is cluttered with too many options — we keep it minimal (Linear aesthetic)

**What we skip**:
- Their "Readability level" selector (Grade 1-16) — too complex for MVP

### StealthWriter
**What we copy**:
- Side-by-side editor layout (input left, output right)
- Named rewrite presets that users can click quickly
- Two core modes (they call them "Ninja" and "Ghost") — we use intensity levels
- Inline editing of output before copying
- Intensity slider (1-10) — we simplify to Light/Medium/Aggressive

**What we improve**:
- They have limited modes — we offer 8 specific writing modes
- Their history UX is basic — we add search, filter, AI score display
- No detection feedback loop — we auto-retry if score is too high

**What we skip**:
- Their "Ghost mode" (full rewrite from scratch) — too risky for meaning preservation

### Phrasly.ai
**What we copy**:
- Dashboard simplicity: paste → select mode → click → get result
- Three intensity levels (Light, Standard, Aggressive) — exactly our approach
- Credit-based system with clear word count display
- Free detector tool (attracts users to the paid humanizer)
- Clean pricing page with feature comparison table

**What we improve**:
- Their API pricing ($0.14/1K words) — we include API in Premium tier
- Limited to 3 modes — we offer 8
- No streaming — we stream for perceived speed
- No preset saving — we add user presets

**What we skip**:
- Their own detection model training (too expensive for MVP) — we use heuristic

---

## MVP Scope (4 Weeks)

### IN SCOPE
- Email/password auth (Google OAuth: week 5)
- Humanizer with 8 modes + 3 intensities
- Multi-pass system (1/2/3 passes by tier)
- Internal heuristic AI detector (free, $0 cost)
- Credit system + word tracking
- History (last 50 items, Pro+)
- Saved presets (Pro+)
- Settings + account deletion
- Landing page + pricing page + legal pages
- Free tier at launch; Stripe in week 3, paid tiers live week 4

### DEFERRED (Post-Launch)
- Google OAuth
- Bulk file upload (PDF/DOCX)
- Public API + API keys
- Chrome extension
- Team workspaces / Business tier
- Referral system
- Multi-language UI (humanizer still supports 30+ output languages)
- Plagiarism checker
- Originality.ai / ZeroGPT paid detector integrations

---

## 1. Authentication & User Management

### REQ-AUTH-001: Email/Password Registration
**EARS**: When a visitor submits a valid email and password on the signup page, the system shall create a new user account, send a confirmation email, and redirect to the dashboard.

**Acceptance Criteria**:
- [ ] Email must be unique and valid format
- [ ] Password minimum 8 chars, at least one number and one letter
- [ ] Confirmation email sent within 30 seconds
- [ ] Account created in `users` table with `free` plan tier
- [ ] Credits initialized: 500 words/month
- [ ] User redirected to dashboard after email confirmation
- [ ] Error shown if email already registered

### REQ-AUTH-002: Login
**EARS**: When a registered user submits valid credentials, the system shall authenticate them and redirect to the dashboard.

**Acceptance Criteria**:
- [ ] Email/password login works
- [ ] Invalid credentials show generic error (no enumeration)
- [ ] Session persists across browser restarts (refresh token)
- [ ] Rate limit: max 5 failed attempts per 15 minutes per IP

### REQ-AUTH-003: Password Reset
**EARS**: When a user requests a password reset, the system shall send a reset link that expires in 1 hour.

**Acceptance Criteria**:
- [ ] Reset email sent within 30 seconds
- [ ] Link expires after 1 hour, single-use
- [ ] New password must meet strength requirements

### REQ-AUTH-004: Session Management
**EARS**: While authenticated, the system shall maintain session with auto-refresh.

**Acceptance Criteria**:
- [ ] JWT access tokens expire in 1 hour
- [ ] Refresh tokens rotate automatically
- [ ] Logout invalidates session

---

## 2. Humanization Engine

### REQ-HUM-001: Text Humanization
**EARS**: When an authenticated user submits text and clicks "Humanize", the system shall rewrite it to reduce AI detection scores while preserving meaning.

**Acceptance Criteria**:
- [ ] Text input accepted up to tier word limit (500/2000/10000)
- [ ] Response streams in real-time (first token < 500ms)
- [ ] Original meaning preserved (>95% meaning retention)
- [ ] Output word count within ±20% of input
- [ ] Proper nouns, numbers, URLs, citations preserved exactly
- [ ] Credits deducted based on input word count

### REQ-HUM-002: Writing Mode Selection
**EARS**: When a user selects a writing mode, the system shall apply mode-specific rewriting rules.

**Acceptance Criteria**:
- [ ] 8 modes: Standard, Academic, Creative, Casual, Formal, Marketing, Essay, Technical
- [ ] Free tier: Standard, Casual, Formal only
- [ ] Pro/Premium: All 8 modes
- [ ] Academic mode preserves citations
- [ ] Technical mode preserves code blocks
- [ ] Default: Standard

### REQ-HUM-003: Intensity Levels
**EARS**: When a user selects intensity, the system shall adjust modification degree.

**Acceptance Criteria**:
- [ ] 3 levels: Light, Medium, Aggressive
- [ ] Light: ~20-30% sentences modified
- [ ] Medium: ~50-60% sentences modified
- [ ] Aggressive: ~80-90% sentences modified
- [ ] Default: Medium

### REQ-HUM-004: Multi-Pass Rewriting
**EARS**: Based on subscription tier, the system shall apply appropriate rewriting passes.

**Acceptance Criteria**:
- [ ] Free: 1 pass (structural)
- [ ] Pro: 2 passes (structural + stylistic)
- [ ] Premium: 3 passes (structural + stylistic + evasion)
- [ ] Passes executed sequentially
- [ ] Total processing < 30s for 2000 words

### REQ-HUM-005: Format Preservation
**EARS**: While humanizing, the system shall preserve all formatting elements.

**Acceptance Criteria**:
- [ ] Paragraphs, lists, headings preserved
- [ ] Code blocks preserved unchanged
- [ ] Bold/italic markers preserved
- [ ] Line breaks respected

### REQ-HUM-006: Streaming Response
**EARS**: When humanization begins, the system shall stream output in real-time.

**Acceptance Criteria**:
- [ ] First token within 500ms
- [ ] Streaming indicator shown
- [ ] User can cancel mid-stream (partial credits refunded)
- [ ] Full output available after stream completes

### REQ-HUM-007: Word Limit Enforcement
**EARS**: When text exceeds tier limit, the system shall reject with upgrade prompt.

**Acceptance Criteria**:
- [ ] Validation before processing
- [ ] Free: 500, Pro: 2000, Premium: 10000 words per request
- [ ] Error includes current limit and upgrade CTA

---

## 3. AI Detection (Internal Heuristic)

### REQ-DET-001: AI Score Display
**EARS**: After humanization, the system shall display an AI detection score.

**Acceptance Criteria**:
- [ ] Score 0-100% (0% = fully human, 100% = fully AI)
- [ ] Visual gauge with color coding (green < 15%, yellow 15-40%, red > 40%)
- [ ] Internal heuristic classifier (free, $0 cost)
- [ ] Score calculation < 2 seconds
- [ ] Before/after scores shown

### REQ-DET-002: Auto Re-humanization
**EARS**: When AI score exceeds 15%, the system shall auto-retry with stronger parameters.

**Acceptance Criteria**:
- [ ] Threshold: 15% AI score
- [ ] Max 3 retry attempts
- [ ] Progressive prompt strengthening
- [ ] Best result returned (lowest AI score)
- [ ] No additional credits for retries
- [ ] Progress shown ("Attempt 2/3...")

### REQ-DET-003: Pluggable Detector Architecture
**EARS**: The system shall support multiple detection providers via strategy pattern.

**Acceptance Criteria**:
- [ ] Provider interface allows adding detectors without refactoring
- [ ] Internal heuristic as default (MVP)
- [ ] Placeholder for Originality.ai (post-launch)
- [ ] Placeholder for ZeroGPT (post-launch)
- [ ] Provider selected based on user tier

---

## 4. Credit System

### REQ-CRD-001: Monthly Allocation
**EARS**: Each billing period, the system shall reset word credits to plan allocation.

**Acceptance Criteria**:
- [ ] Free: 500 words/month
- [ ] Pro: 50,000 words/month
- [ ] Premium: 200,000 words/month
- [ ] Reset on subscription anniversary
- [ ] Unused credits don't roll over
- [ ] Bonus credits (from packs) don't expire monthly

### REQ-CRD-002: Credit Deduction
**EARS**: On humanization, the system shall deduct input word count atomically.

**Acceptance Criteria**:
- [ ] Deduction atomic (no partial charges on failure)
- [ ] Insufficient credits = rejection with upgrade prompt
- [ ] Retries don't cost additional credits
- [ ] Cancelled requests refund credits
- [ ] Bonus balance used first, then monthly

### REQ-CRD-003: Balance Display
**EARS**: While logged in, the system shall show current credit balance.

**Acceptance Criteria**:
- [ ] Balance in header (always visible)
- [ ] Format: "X / Y words remaining"
- [ ] Color: green (>50%), yellow (20-50%), red (<20%)
- [ ] Low credit warning at 10%

---

## 5. Payments (Week 3-4)

### REQ-PAY-001: Stripe Checkout
**EARS**: When user selects a plan, the system shall redirect to Stripe Checkout.

**Acceptance Criteria**:
- [ ] Pro ($15/mo), Premium ($30/mo)
- [ ] Annual: 20% discount
- [ ] Credit packs: 10K ($5), 50K ($20)
- [ ] Success redirect to dashboard
- [ ] Stripe customer linked on first purchase

### REQ-PAY-002: Webhook Processing
**EARS**: When Stripe sends webhook, the system shall update database.

**Acceptance Criteria**:
- [ ] Signature verified
- [ ] Idempotent processing
- [ ] Events: checkout.completed, invoice.paid, invoice.failed, subscription.updated, subscription.deleted
- [ ] User tier + credits updated within 5 seconds

---

## 6. Dashboard UI

### REQ-UI-001: Humanizer Workspace
**EARS**: Dashboard displays side-by-side editor (input/output).

**Acceptance Criteria**:
- [ ] Left: text input with placeholder
- [ ] Right: humanized output (initially empty)
- [ ] Mode selector + intensity selector above input
- [ ] "Humanize" button (prominent)
- [ ] Real-time word counter
- [ ] Credit balance in header
- [ ] Mobile: stacked layout

### REQ-UI-002: Output Actions
**EARS**: After humanization, provide copy/download/compare actions.

**Acceptance Criteria**:
- [ ] Copy to clipboard with toast
- [ ] Download as .txt
- [ ] Diff view (original vs humanized)
- [ ] AI score badge
- [ ] "Re-humanize" button

### REQ-UI-003: History (Pro+)
**EARS**: Pro+ users can view last 50 humanizations.

**Acceptance Criteria**:
- [ ] List: date, preview, mode, AI score, word count
- [ ] Expand for full text
- [ ] Delete individual entries
- [ ] Free tier: upgrade prompt

### REQ-UI-004: Presets (Pro+)
**EARS**: Users can save mode/intensity combinations.

**Acceptance Criteria**:
- [ ] Save as named preset
- [ ] Load applies settings instantly
- [ ] Edit/delete presets
- [ ] Max 20 per user

### REQ-UI-005: Dark/Light Mode
**EARS**: System supports dark (default) and light mode.

**Acceptance Criteria**:
- [ ] Dark default, toggle in header
- [ ] Persisted in localStorage
- [ ] Respects OS preference on first visit

---

## 7. Account Settings

### REQ-SET-001: Profile Management
**EARS**: Users can view/update profile and change password.

**Acceptance Criteria**:
- [ ] View: name, email, plan, member since
- [ ] Edit: name
- [ ] Password change requires current password

### REQ-SET-002: Account Deletion
**EARS**: Users can permanently delete their account.

**Acceptance Criteria**:
- [ ] Requires password confirmation
- [ ] Cancels active subscription
- [ ] Deletes all user data
- [ ] 30-day soft delete window

---

## 8. Landing & Legal Pages

### REQ-MKT-001: Landing Page
**EARS**: Public landing page explains product and drives signups.

**Acceptance Criteria**:
- [ ] Hero with value prop + CTA
- [ ] Feature highlights (modes, detection score, multi-pass)
- [ ] Social proof section
- [ ] Pricing comparison
- [ ] Footer with legal links

### REQ-MKT-002: Pricing Page
**EARS**: Clear pricing comparison drives upgrades.

**Acceptance Criteria**:
- [ ] Free / Pro / Premium comparison table
- [ ] Monthly + annual toggle
- [ ] Feature checkmarks per tier
- [ ] CTA buttons per tier

### REQ-MKT-003: Legal Pages
**EARS**: ToS, Privacy Policy, and AUP accessible from footer.

**Acceptance Criteria**:
- [ ] Terms of Service
- [ ] Privacy Policy
- [ ] Acceptable Use Policy (not for academic dishonesty disclaimer)
- [ ] ToS acceptance on signup
