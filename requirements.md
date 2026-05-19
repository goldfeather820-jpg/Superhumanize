# Requirements — HumanizeAI

## Document Info
- **Version**: 1.0
- **Last Updated**: 2025-05-19
- **Format**: EARS (Easy Approach to Requirements Syntax)

---

## 1. Authentication & User Management

### REQ-AUTH-001: Email/Password Registration
**EARS**: When a visitor submits a valid email and password on the signup page, the system shall create a new user account, send a confirmation email, and redirect to the dashboard.

**Acceptance Criteria**:
- [ ] Email must be unique and valid format
- [ ] Password must be minimum 8 characters with at least one number and one letter
- [ ] Confirmation email sent within 30 seconds via Resend
- [ ] Account created in `users` table with `free` plan tier
- [ ] Credits initialized: 500 words/month in `credits` table
- [ ] User redirected to dashboard after email confirmation
- [ ] Error shown if email already registered

### REQ-AUTH-002: Google OAuth Registration
**EARS**: When a visitor clicks "Sign up with Google", the system shall initiate Google OAuth flow and create a new account upon successful authentication.

**Acceptance Criteria**:
- [ ] Google OAuth consent screen displayed
- [ ] Account created with Google profile data (name, email, avatar)
- [ ] No email confirmation required for OAuth users
- [ ] Duplicate email handled (link to existing account or error)
- [ ] Redirect to dashboard after successful OAuth

### REQ-AUTH-003: Login
**EARS**: When a registered user submits valid credentials, the system shall authenticate them and redirect to the dashboard.

**Acceptance Criteria**:
- [ ] Email/password login works
- [ ] Google OAuth login works for existing accounts
- [ ] Invalid credentials show generic error (no enumeration)
- [ ] Session persists across browser restarts (refresh token)
- [ ] Rate limit: max 5 failed attempts per 15 minutes per IP

### REQ-AUTH-004: Password Reset
**EARS**: When a user requests a password reset, the system shall send a reset link to their email that expires in 1 hour.

**Acceptance Criteria**:
- [ ] Reset email sent within 30 seconds
- [ ] Link expires after 1 hour
- [ ] Link can only be used once
- [ ] New password must meet strength requirements
- [ ] User notified of successful password change

### REQ-AUTH-005: Session Management
**EARS**: While a user is authenticated, the system shall maintain their session and automatically refresh tokens before expiration.

**Acceptance Criteria**:
- [ ] JWT access tokens expire in 1 hour
- [ ] Refresh tokens rotate automatically
- [ ] Logout invalidates all tokens
- [ ] Multiple device sessions supported
- [ ] Session displayed on settings page

---

## 2. Humanization Engine

### REQ-HUM-001: Basic Text Humanization
**EARS**: When an authenticated user submits text and clicks "Humanize", the system shall rewrite the text to reduce AI detection scores while preserving meaning.

**Acceptance Criteria**:
- [ ] Text input accepted up to tier word limit (500/2000/10000)
- [ ] Response streams in real-time (first token < 500ms)
- [ ] Original meaning preserved (manual QA benchmark: >95% meaning retention)
- [ ] Output word count within ±20% of input
- [ ] Proper nouns, numbers, URLs preserved exactly
- [ ] Credits deducted based on input word count

### REQ-HUM-002: Writing Mode Selection
**EARS**: When a user selects a writing mode before humanizing, the system shall apply mode-specific rewriting rules to the output.

**Acceptance Criteria**:
- [ ] 8 modes available: Standard, Academic, Creative, Casual, Formal, Marketing, Essay, Technical
- [ ] Free tier: Standard, Casual, Formal only
- [ ] Pro/Premium: All 8 modes
- [ ] Academic mode preserves citations (Author, Year) format
- [ ] Technical mode preserves code blocks unchanged
- [ ] Mode selection persists in session
- [ ] Default mode: Standard

### REQ-HUM-003: Intensity Level Selection
**EARS**: When a user selects an intensity level, the system shall adjust the degree of text modification accordingly.

**Acceptance Criteria**:
- [ ] 3 levels: Light, Medium, Aggressive
- [ ] Light: ~20-30% of sentences modified
- [ ] Medium: ~50-60% of sentences modified
- [ ] Aggressive: ~80-90% of sentences modified
- [ ] Default: Medium
- [ ] Higher intensity = lower AI score but more deviation from original

### REQ-HUM-004: Multi-Pass Rewriting
**EARS**: Based on the user's subscription tier, the system shall apply the appropriate number of rewriting passes.

**Acceptance Criteria**:
- [ ] Free: 1 pass (structural only)
- [ ] Pro: 2 passes (structural + stylistic)
- [ ] Premium: 3 passes (structural + stylistic + evasion)
- [ ] Each pass builds on the previous output
- [ ] Passes executed sequentially, not in parallel
- [ ] Total processing time < 30 seconds for 2000 words

### REQ-HUM-005: Format Preservation
**EARS**: While humanizing text, the system shall preserve all formatting elements in the input.

**Acceptance Criteria**:
- [ ] Paragraphs maintained (double newlines)
- [ ] Bullet/numbered lists preserved
- [ ] Headings preserved (markdown or plain text indicators)
- [ ] Code blocks preserved unchanged
- [ ] Bold/italic markers preserved
- [ ] Indentation maintained
- [ ] Line breaks within paragraphs respected

### REQ-HUM-006: Streaming Response
**EARS**: When humanization begins, the system shall stream the output text to the user in real-time.

**Acceptance Criteria**:
- [ ] First token appears within 500ms of request
- [ ] Text streams word-by-word or chunk-by-chunk
- [ ] UI shows typing/streaming indicator
- [ ] User can cancel mid-stream (partial credits refunded)
- [ ] Connection drops handled gracefully (resume or retry)
- [ ] Full output available for copy/download after streaming completes

### REQ-HUM-007: Word Limit Enforcement
**EARS**: When a user submits text exceeding their tier's word limit, the system shall reject the request with a clear upgrade prompt.

**Acceptance Criteria**:
- [ ] Word count validated before processing
- [ ] Free: max 500 words per request
- [ ] Pro: max 2,000 words per request
- [ ] Premium: max 10,000 words per request
- [ ] Error message includes current limit and upgrade CTA
- [ ] Word counter shows red when approaching/exceeding limit

---

## 3. AI Detection & Feedback Loop

### REQ-DET-001: AI Detection Scoring
**EARS**: After humanization completes, the system shall run the output through AI detectors and display the score to the user.

**Acceptance Criteria**:
- [ ] Score displayed as percentage (0% = fully human, 100% = fully AI)
- [ ] Visual gauge/meter shows score with color coding (green < 15%, yellow 15-40%, red > 40%)
- [ ] Free/Pro: Internal classifier + ZeroGPT API
- [ ] Premium: Originality.ai API (most accurate)
- [ ] Score calculation completes within 5 seconds
- [ ] "Before" and "After" scores both shown

### REQ-DET-002: Automatic Re-humanization
**EARS**: When the AI detection score exceeds 15% after humanization, the system shall automatically attempt re-humanization with stronger parameters.

**Acceptance Criteria**:
- [ ] Threshold: 15% AI score
- [ ] Max 3 retry attempts
- [ ] Each retry uses progressively stronger prompts
- [ ] Best result (lowest AI score) returned to user
- [ ] No additional credits charged for retries
- [ ] User sees retry progress ("Attempt 2/3...")
- [ ] If all retries exceed threshold, return best result with warning

### REQ-DET-003: Detection Provider Abstraction
**EARS**: The system shall support multiple AI detection providers with a unified interface.

**Acceptance Criteria**:
- [ ] Provider interface allows adding new detectors without code changes
- [ ] Graceful fallback if a provider is unavailable
- [ ] Provider selection based on user tier
- [ ] API keys managed securely in environment variables
- [ ] Rate limiting per provider to stay within API limits
- [ ] Caching of detection results (same text = same score within 1 hour)

---

## 4. Credit System

### REQ-CRD-001: Monthly Credit Allocation
**EARS**: When a new billing period begins, the system shall reset the user's word credits to their plan's monthly allocation.

**Acceptance Criteria**:
- [ ] Free: 500 words/month
- [ ] Pro: 50,000 words/month
- [ ] Premium: 200,000 words/month
- [ ] Business: 1,000,000 words/month
- [ ] Reset occurs on subscription anniversary date
- [ ] Unused credits do NOT roll over
- [ ] Bonus credits (from packs) do NOT expire monthly

### REQ-CRD-002: Credit Deduction
**EARS**: When a humanization request is processed, the system shall deduct the input word count from the user's available credits.

**Acceptance Criteria**:
- [ ] Words counted before processing begins
- [ ] Deduction is atomic (no partial charges on failure)
- [ ] If insufficient credits, request rejected with upgrade prompt
- [ ] Retries (feedback loop) do NOT cost additional credits
- [ ] Cancelled requests refund credits (if cancelled before completion)
- [ ] Credits deducted from bonus balance first, then monthly

### REQ-CRD-003: Credit Pack Purchase
**EARS**: When a user purchases a credit pack, the system shall immediately add the bonus credits to their balance.

**Acceptance Criteria**:
- [ ] Packs: 10K words ($5), 50K words ($20)
- [ ] One-time Stripe payment (not subscription)
- [ ] Credits added instantly after successful payment
- [ ] Bonus credits tracked separately from monthly allocation
- [ ] Bonus credits never expire
- [ ] Purchase history visible on billing page

### REQ-CRD-004: Credit Balance Display
**EARS**: While a user is logged in, the system shall display their current credit balance and usage.

**Acceptance Criteria**:
- [ ] Balance shown in header/sidebar (always visible)
- [ ] Format: "X / Y words remaining"
- [ ] Color coding: green (>50%), yellow (20-50%), red (<20%)
- [ ] Tooltip shows breakdown (monthly + bonus)
- [ ] Low credit warning at 10% remaining
- [ ] Usage chart on settings/billing page (daily/weekly/monthly)

### REQ-CRD-005: Usage Tracking
**EARS**: For every humanization request, the system shall log usage data for analytics and billing.

**Acceptance Criteria**:
- [ ] Log: user_id, word_count, model_used, tokens_consumed, cost_estimate
- [ ] Timestamp for each usage event
- [ ] Usage queryable by date range
- [ ] Admin can view aggregate usage stats
- [ ] Usage data included in GDPR export

---

## 5. Subscription & Payments

### REQ-PAY-001: Subscription Checkout
**EARS**: When a user selects a plan, the system shall redirect to Stripe Checkout to complete payment.

**Acceptance Criteria**:
- [ ] Plans: Pro ($15/mo), Premium ($30/mo), Business ($99/mo)
- [ ] Annual option: 20% discount ($12/mo, $24/mo, $79/mo billed annually)
- [ ] Stripe Checkout handles card input (PCI compliant)
- [ ] Success redirect to dashboard with confirmation
- [ ] Cancel redirect back to pricing page
- [ ] Stripe customer created/linked on first purchase

### REQ-PAY-002: Subscription Management
**EARS**: While subscribed, a user shall be able to upgrade, downgrade, or cancel their subscription.

**Acceptance Criteria**:
- [ ] Upgrade: prorated, takes effect immediately
- [ ] Downgrade: takes effect at end of current period
- [ ] Cancel: access until end of current period, then reverts to Free
- [ ] Stripe billing portal accessible for self-service
- [ ] Plan change reflected in UI immediately
- [ ] Credits adjusted on plan change (upgrade: immediate increase, downgrade: at next period)

### REQ-PAY-003: Webhook Processing
**EARS**: When Stripe sends a webhook event, the system shall process it and update the database accordingly.

**Acceptance Criteria**:
- [ ] Events handled: checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.updated, customer.subscription.deleted
- [ ] Webhook signature verified (reject tampered events)
- [ ] Idempotent processing (same event processed twice = no duplicate effects)
- [ ] Failed processing retried (Stripe auto-retries)
- [ ] Database updated within 5 seconds of webhook receipt
- [ ] Error alerts sent to admin on processing failures

### REQ-PAY-004: Failed Payment Handling
**EARS**: When a subscription payment fails, the system shall notify the user and initiate dunning.

**Acceptance Criteria**:
- [ ] Email sent immediately on first failure
- [ ] Grace period: 7 days to update payment method
- [ ] Reminder emails at day 3 and day 6
- [ ] After grace period: subscription cancelled, revert to Free
- [ ] User can re-subscribe at any time
- [ ] Access maintained during grace period

---

## 6. User Dashboard & UI

### REQ-UI-001: Humanizer Workspace
**EARS**: When a user navigates to the dashboard, the system shall display a side-by-side editor with input and output panels.

**Acceptance Criteria**:
- [ ] Left panel: text input with placeholder text
- [ ] Right panel: humanized output (initially empty)
- [ ] Mode selector dropdown above input
- [ ] Intensity selector (radio/toggle) above input
- [ ] "Humanize" button (prominent, primary color)
- [ ] Word counter below input (updates in real-time)
- [ ] Credit balance visible in header
- [ ] Mobile: stacked layout (input above, output below)

### REQ-UI-002: Output Actions
**EARS**: After humanization completes, the system shall provide actions to copy, download, or share the output.

**Acceptance Criteria**:
- [ ] Copy button: copies to clipboard, shows "Copied!" toast
- [ ] Download as .txt: plain text download
- [ ] Download as .docx: formatted Word document
- [ ] Compare button: shows diff highlighting (original vs humanized)
- [ ] AI score badge displayed on output
- [ ] "Re-humanize" button to run again with different settings

### REQ-UI-003: Humanization History
**EARS**: When a Pro+ user navigates to History, the system shall display their last 100 humanizations.

**Acceptance Criteria**:
- [ ] List view with: date, first 50 chars of input, mode, AI score, word count
- [ ] Click to expand: full original and humanized text
- [ ] Search/filter by date range, mode, or keyword
- [ ] Delete individual entries
- [ ] Free tier: history disabled (upgrade prompt)
- [ ] Sorted by most recent first
- [ ] Pagination or infinite scroll

### REQ-UI-004: Presets
**EARS**: When a user saves a preset, the system shall store their mode/intensity/instructions combination for quick reuse.

**Acceptance Criteria**:
- [ ] Save current settings as named preset
- [ ] Presets include: name, mode, intensity, custom instructions
- [ ] Load preset applies all settings with one click
- [ ] Edit and delete presets
- [ ] Max 20 presets per user
- [ ] Pro+ feature only

### REQ-UI-005: Dark/Light Mode
**EARS**: The system shall support dark and light modes with dark as default, togglable via header control.

**Acceptance Criteria**:
- [ ] Dark mode is default
- [ ] Toggle in header (sun/moon icon)
- [ ] Preference persisted in localStorage
- [ ] Respects OS preference on first visit
- [ ] No flash of wrong theme on page load
- [ ] All components properly themed in both modes

### REQ-UI-006: Keyboard Shortcuts
**EARS**: While on the dashboard, the system shall support keyboard shortcuts for common actions.

**Acceptance Criteria**:
- [ ] Cmd/Ctrl+Enter: trigger humanization
- [ ] Cmd/Ctrl+C: copy output (when output panel focused)
- [ ] Cmd/Ctrl+K: open command palette (optional, Phase 2)
- [ ] Shortcuts displayed in tooltip on hover
- [ ] Shortcuts work cross-platform (Mac Cmd, Windows Ctrl)

### REQ-UI-007: Responsive Design
**EARS**: The system shall be fully functional on mobile devices (320px+).

**Acceptance Criteria**:
- [ ] Dashboard usable on phones (stacked layout)
- [ ] All buttons/inputs touch-friendly (min 44px tap targets)
- [ ] Navigation collapses to hamburger menu on mobile
- [ ] Text editor scrollable, not cramped
- [ ] Pricing page readable on mobile
- [ ] No horizontal scroll on any page

---

## 7. Account Settings

### REQ-SET-001: Profile Management
**EARS**: When a user navigates to Settings, the system shall allow them to view and update their profile.

**Acceptance Criteria**:
- [ ] View: name, email, avatar, plan tier, member since
- [ ] Edit: name, avatar (upload)
- [ ] Email change requires re-verification
- [ ] Password change requires current password
- [ ] Changes saved with success toast

### REQ-SET-002: Account Deletion
**EARS**: When a user requests account deletion, the system shall permanently delete all their data after confirmation.

**Acceptance Criteria**:
- [ ] Requires password confirmation
- [ ] Shows warning about data loss
- [ ] Cancels active subscription in Stripe
- [ ] Deletes all user data (humanizations, presets, usage logs)
- [ ] Email confirmation sent
- [ ] 30-day soft delete window (can recover if they contact support)
- [ ] GDPR compliant

### REQ-SET-003: Data Export (GDPR)
**EARS**: When a user requests data export, the system shall generate a downloadable archive of all their data within 24 hours.

**Acceptance Criteria**:
- [ ] Includes: profile, humanization history, usage logs, presets
- [ ] Format: JSON archive (.zip)
- [ ] Download link sent via email when ready
- [ ] Link expires after 7 days
- [ ] Rate limit: max 1 export per 24 hours
- [ ] Compliant with GDPR Article 20

---

## 8. Public API (Premium+)

### REQ-API-001: API Key Management
**EARS**: When a Premium+ user navigates to API settings, the system shall allow them to create and manage API keys.

**Acceptance Criteria**:
- [ ] Create new API key (shows full key once, then only last 4 chars)
- [ ] Name each key for identification
- [ ] View last used timestamp
- [ ] Revoke individual keys
- [ ] Max 5 active keys per user
- [ ] Keys use same credit pool as web usage

### REQ-API-002: Public Humanization API
**EARS**: When a valid API key is provided, the system shall accept humanization requests via REST API.

**Acceptance Criteria**:
- [ ] Endpoint: POST /api/v1/humanize
- [ ] Auth: Bearer token (API key)
- [ ] Request body: { text, mode, intensity }
- [ ] Response: { humanized_text, ai_score, words_used }
- [ ] Rate limit: 60 requests/minute per key
- [ ] Same word limits as web (per tier)
- [ ] Streaming supported via SSE

---

## 9. Bulk Processing (Premium+)

### REQ-BULK-001: File Upload Humanization
**EARS**: When a Premium+ user uploads a document file, the system shall parse it, humanize the content, and return the processed file.

**Acceptance Criteria**:
- [ ] Supported formats: .txt, .docx, .pdf
- [ ] Max file size: 10MB
- [ ] Preserves document formatting (headings, lists, paragraphs)
- [ ] Shows progress indicator during processing
- [ ] Download result in same format as upload
- [ ] Credits deducted based on extracted word count
- [ ] Queue-based processing (don't block UI)

---

## 10. Team Features (Business)

### REQ-TEAM-001: Team Workspace
**EARS**: When a Business user creates a team, the system shall provide a shared workspace with pooled credits.

**Acceptance Criteria**:
- [ ] Create team with name
- [ ] Invite members via email (max 5 seats)
- [ ] Shared credit pool (1M words/month)
- [ ] Admin can view all team member usage
- [ ] Members see only their own history
- [ ] Remove members (immediate access revocation)

---

## 11. Security & Rate Limiting

### REQ-SEC-001: Rate Limiting
**EARS**: The system shall rate limit all API endpoints to prevent abuse.

**Acceptance Criteria**:
- [ ] Humanize endpoint: 10 req/min (Free), 30 req/min (Pro), 60 req/min (Premium)
- [ ] Auth endpoints: 5 req/min per IP
- [ ] General API: 100 req/min per user
- [ ] Rate limit headers included in response (X-RateLimit-*)
- [ ] 429 response with retry-after when exceeded
- [ ] Implemented via Upstash Redis (edge-compatible)

### REQ-SEC-002: Input Sanitization
**EARS**: Before processing any user input, the system shall sanitize it to prevent prompt injection and XSS.

**Acceptance Criteria**:
- [ ] Strip potential prompt injection patterns
- [ ] Sanitize HTML/script tags in text input
- [ ] Max input length enforced (server-side)
- [ ] Reject inputs with suspicious patterns (log for review)
- [ ] Output escaped before rendering in UI

### REQ-SEC-003: Row Level Security
**EARS**: The database shall enforce row-level security so users can only access their own data.

**Acceptance Criteria**:
- [ ] RLS enabled on all user-facing tables
- [ ] Policies: users can SELECT/INSERT/UPDATE/DELETE only their own rows
- [ ] Service role bypasses RLS (for webhooks, admin)
- [ ] Team table: members can read team data, admin can write
- [ ] No data leakage between users verified by test

---

## 12. Email Notifications

### REQ-EMAIL-001: Transactional Emails
**EARS**: The system shall send transactional emails for key user events.

**Acceptance Criteria**:
- [ ] Welcome email on signup
- [ ] Password reset email
- [ ] Payment confirmation
- [ ] Payment failure notification
- [ ] Credit low warning (10% remaining)
- [ ] Account deletion confirmation
- [ ] Data export ready notification
- [ ] All emails from branded domain
- [ ] Unsubscribe link in marketing emails (not transactional)

---

## 13. Analytics & Monitoring

### REQ-MON-001: User Analytics
**EARS**: The system shall track user events for product analytics.

**Acceptance Criteria**:
- [ ] Events: signup, login, humanize, upgrade, churn
- [ ] Properties: plan tier, word count, mode, intensity
- [ ] Funnel: signup → first humanize → upgrade
- [ ] PostHog integration for event tracking
- [ ] No PII in analytics events (use anonymous IDs)

### REQ-MON-002: Error Monitoring
**EARS**: The system shall capture and report all errors for debugging.

**Acceptance Criteria**:
- [ ] Sentry integration for frontend and backend
- [ ] Source maps uploaded for readable stack traces
- [ ] Error grouping and deduplication
- [ ] Alert on new error types (Slack/email)
- [ ] User context attached (anonymized) for reproduction
- [ ] Performance monitoring (transaction traces)

---

## 14. Legal & Compliance

### REQ-LEG-001: Legal Pages
**EARS**: The system shall display Terms of Service, Privacy Policy, and Acceptable Use Policy.

**Acceptance Criteria**:
- [ ] Terms of Service page accessible from footer
- [ ] Privacy Policy page accessible from footer
- [ ] Acceptable Use Policy (disclaimer: not for academic dishonesty)
- [ ] Cookie consent banner (if analytics uses cookies)
- [ ] Users must accept ToS on signup
- [ ] Last updated date displayed on each legal page
