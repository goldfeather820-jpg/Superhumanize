# Implementation Tasks — HumanizeAI

## Document Info
- **Version**: 1.0
- **Last Updated**: 2025-05-19
- **Estimate**: Each task < 1 hour

---

## Phase 1: Project Setup, Database & Auth

### 1.1 Project Initialization
- [ ] Initialize Next.js 14 project with App Router and TypeScript
- [ ] Configure Tailwind CSS and shadcn/ui
- [ ] Set up ESLint + Prettier with project conventions
- [ ] Create folder structure per structure.md specification
- [ ] Add path aliases (@/ for src/) in tsconfig
- [ ] Create .env.example with all required variables
- [ ] Set up Zod schema for environment variable validation (src/lib/config.ts)
- [ ] Install core dependencies (zod, stripe, @supabase/supabase-js, etc.)
- [ ] Configure next.config.ts (headers, rewrites, security)

### 1.2 Supabase Setup
- [ ] Create Supabase project and obtain keys
- [ ] Write SQL migration: users table with RLS
- [ ] Write SQL migration: subscriptions table with RLS
- [ ] Write SQL migration: credits table with RLS
- [ ] Write SQL migration: humanizations table with RLS
- [ ] Write SQL migration: presets table with RLS
- [ ] Write SQL migration: api_keys table with RLS
- [ ] Write SQL migration: usage_logs table with RLS
- [ ] Write SQL migration: referrals table with RLS
- [ ] Write SQL migration: teams + team_members tables with RLS
- [ ] Write SQL migration: deduct_credits function
- [ ] Write SQL migration: reset_monthly_credits function
- [ ] Write SQL migration: updated_at triggers
- [ ] Generate TypeScript types from Supabase schema
- [ ] Create Supabase client utilities (server.ts, client.ts, admin.ts)
- [ ] Set up Supabase middleware for Next.js (token refresh)
- [ ] Create seed.sql with test data

### 1.3 Authentication
- [ ] Configure Supabase Auth (email + Google OAuth provider)
- [ ] Create auth callback route handler (/api/auth/callback)
- [ ] Build signup page (/login) with email/password form
- [ ] Add Google OAuth button to signup/login page
- [ ] Implement login page with email/password
- [ ] Implement forgot-password page and reset flow
- [ ] Create auth middleware (src/lib/supabase/middleware.ts)
- [ ] Create protected route wrapper (redirect to login if unauthenticated)
- [ ] Implement post-signup hook: create user + credits rows
- [ ] Implement logout functionality
- [ ] Add rate limiting to auth endpoints (5/min per IP)
- [ ] Test: signup → confirm email → login → access dashboard
- [ ] Test: Google OAuth signup → auto-create user record

---

## Phase 2: Humanization Engine + Gemini Integration

### 2.1 Gemini Client Setup
- [ ] Install @google/generative-ai SDK
- [ ] Create Gemini client factory (src/lib/gemini/client.ts)
- [ ] Implement model selection logic based on user plan
- [ ] Implement context caching for system prompts
- [ ] Create streaming response wrapper utility
- [ ] Add exponential backoff retry logic for Gemini calls
- [ ] Test: basic Gemini API call with streaming

### 2.2 Prompt System
- [ ] Create base system prompt template (src/lib/prompts/base-system.ts)
- [ ] Create Standard mode prompt (src/lib/prompts/modes/standard.ts)
- [ ] Create Academic mode prompt with citation preservation rules
- [ ] Create Creative mode prompt with high burstiness/perplexity
- [ ] Create Casual mode prompt with contractions and colloquialisms
- [ ] Create Formal mode prompt with professional tone
- [ ] Create Marketing mode prompt with persuasive language
- [ ] Create Essay mode prompt with thesis-driven structure
- [ ] Create Technical mode prompt with code block preservation
- [ ] Create intensity modifiers: light, medium, aggressive
- [ ] Create Pass 1 prompt: structural rewriting
- [ ] Create Pass 2 prompt: stylistic humanization
- [ ] Create Pass 3 prompt: detector evasion (targeted rewrite)
- [ ] Build prompt builder that composes mode + intensity + pass
- [ ] Create AI word replacement dictionary constant
- [ ] Test: each mode produces appropriately styled output

### 2.3 Text Processing Pipeline
- [ ] Create text preprocessor (normalize input, count words, detect language)
- [ ] Create format preserver (extract and re-inject formatting markers)
- [ ] Create proper noun/citation/URL extractor (to protect from rewriting)
- [ ] Implement humanizer pipeline orchestrator (multi-pass logic)
- [ ] Implement word count validation against plan limits
- [ ] Implement input sanitization (prompt injection prevention)
- [ ] Create output post-processor (clean up, verify preservation)
- [ ] Test: pipeline preserves code blocks, URLs, citations
- [ ] Test: multi-pass pipeline executes correct number of passes per tier

### 2.4 Humanization API Routes
- [ ] Create POST /api/humanize/run (non-streaming, full result)
- [ ] Create POST /api/humanize/stream (SSE streaming response)
- [ ] Add Zod request validation schemas for humanize endpoints
- [ ] Integrate credit check before processing
- [ ] Integrate credit deduction after successful processing
- [ ] Save humanization record to database
- [ ] Log usage to usage_logs table
- [ ] Add rate limiting to humanize endpoints
- [ ] Handle cancellation (abort signal, partial credit refund)
- [ ] Test: end-to-end humanization with credit deduction

---

## Phase 3: AI Detection & Feedback Loop

### 3.1 Detection Service
- [ ] Create detector provider interface (src/features/detector/detector.types.ts)
- [ ] Implement internal classifier (basic heuristic-based AI scoring)
- [ ] Implement ZeroGPT API client (src/features/detector/providers/zerogpt.ts)
- [ ] Implement Originality.ai API client (src/features/detector/providers/originality.ts)
- [ ] Create detection service orchestrator (provider selection by tier)
- [ ] Add result caching (same text = same score within 1 hour)
- [ ] Handle provider failures gracefully (fallback to internal)
- [ ] Test: each provider returns valid score

### 3.2 Feedback Loop
- [ ] Implement post-humanization detection scoring
- [ ] Implement auto-retry logic (score > 15%, max 3 attempts)
- [ ] Implement progressive prompt strengthening on retry
- [ ] Implement best-result selection (lowest AI score across attempts)
- [ ] Track retry count and best score in humanization record
- [ ] Ensure retries don't deduct additional credits
- [ ] Test: feedback loop triggers and improves scores

### 3.3 Detection API Route
- [ ] Create POST /api/detect endpoint
- [ ] Add tier-based provider selection
- [ ] Return per-sentence scores (when available from provider)
- [ ] Rate limit detection endpoint (prevent abuse as free detector)
- [ ] Test: detection scores returned correctly per tier

---

## Phase 4: Credit System + Stripe Integration

### 4.1 Credit Management
- [ ] Create credit service (src/features/credits/credit-service.ts)
- [ ] Implement get balance (monthly remaining + bonus)
- [ ] Implement deduct credits (calls DB function atomically)
- [ ] Implement refund credits (for cancellations)
- [ ] Implement add bonus credits (for credit pack purchases)
- [ ] Implement monthly reset logic (triggered by cron or webhook)
- [ ] Create credit guard middleware (check before processing)
- [ ] Create GET /api/credits endpoint
- [ ] Create GET /api/credits/usage endpoint (with date range)
- [ ] Test: credit deduction, insufficient credits rejection, bonus handling

### 4.2 Stripe Setup
- [ ] Create Stripe products and prices (Pro/Premium/Business monthly+annual)
- [ ] Create Stripe credit pack prices (10K, 50K)
- [ ] Create Stripe service (src/features/stripe/stripe-service.ts)
- [ ] Implement checkout session creation (subscription)
- [ ] Implement checkout session creation (one-time credit pack)
- [ ] Implement billing portal session creation
- [ ] Create POST /api/stripe/checkout endpoint
- [ ] Create POST /api/stripe/portal endpoint

### 4.3 Stripe Webhooks
- [ ] Create POST /api/stripe/webhook endpoint with signature verification
- [ ] Handle checkout.session.completed (new subscription)
- [ ] Handle invoice.paid (renewal, credit reset)
- [ ] Handle invoice.payment_failed (dunning initiation)
- [ ] Handle customer.subscription.updated (plan change)
- [ ] Handle customer.subscription.deleted (cancellation)
- [ ] Implement idempotent webhook processing
- [ ] Update user plan_tier on subscription changes
- [ ] Adjust credit limits on plan changes
- [ ] Test: full subscription lifecycle (create → renew → cancel)

### 4.4 Dunning & Notifications
- [ ] Create email templates with React Email (welcome, payment failed, credit warning)
- [ ] Implement payment failure email (immediate)
- [ ] Implement dunning reminders (day 3, day 6)
- [ ] Implement grace period logic (7 days before downgrade)
- [ ] Implement low-credit warning email (10% remaining)
- [ ] Test: dunning email sequence triggered correctly

---

## Phase 5: Frontend (API-Ready)

> Note: Frontend will be built in Lovable. These tasks document the API contracts
> and create minimal reference UI components for testing.

### 5.1 Layout & Navigation
- [ ] Create root layout with theme provider (dark/light mode)
- [ ] Create dashboard layout with sidebar navigation
- [ ] Create header component with credit balance display
- [ ] Create mobile-responsive navigation (hamburger menu)
- [ ] Implement dark/light mode toggle with localStorage persistence
- [ ] Create loading skeleton components
- [ ] Create toast notification provider

### 5.2 Humanizer Workspace Page
- [ ] Create text input editor component (with word counter)
- [ ] Create text output panel component (with streaming support)
- [ ] Create mode selector dropdown
- [ ] Create intensity selector (radio group)
- [ ] Create "Humanize" button with loading state
- [ ] Integrate streaming API call (use-humanize hook)
- [ ] Display AI score gauge after completion
- [ ] Implement copy-to-clipboard button
- [ ] Implement download as .txt
- [ ] Implement diff view (original vs humanized)
- [ ] Add keyboard shortcut: Cmd+Enter to humanize
- [ ] Create empty state (no output yet)
- [ ] Create error state (API failure)
- [ ] Test: full humanization flow in UI

### 5.3 History Page
- [ ] Create history list view with pagination
- [ ] Create expandable history item (show full text)
- [ ] Add search/filter controls (date, mode)
- [ ] Implement delete humanization
- [ ] Show upgrade prompt for Free users
- [ ] Test: history CRUD operations

### 5.4 Presets Page
- [ ] Create preset list view
- [ ] Create preset creation form (name, mode, intensity, instructions)
- [ ] Implement load preset (applies settings to workspace)
- [ ] Implement edit/delete preset
- [ ] Enforce max 20 presets limit
- [ ] Test: preset CRUD and loading

### 5.5 Settings Pages
- [ ] Create account settings page (profile edit, password change)
- [ ] Create billing page (current plan, usage chart, upgrade buttons)
- [ ] Create API keys page (Premium+ only)
- [ ] Implement account deletion flow (confirmation dialog)
- [ ] Implement GDPR data export request
- [ ] Create usage chart component (daily word count)
- [ ] Test: settings update, plan display

### 5.6 Marketing Pages
- [ ] Create landing page (hero, features, social proof, CTA)
- [ ] Create pricing page (plan comparison table)
- [ ] Create footer with legal links
- [ ] Ensure all pages are mobile responsive
- [ ] Add SEO metadata (title, description, OG tags)

---

## Phase 6: Advanced Features

### 6.1 Bulk File Processing
- [ ] Install mammoth (docx) and pdf-parse (pdf) packages
- [ ] Create file parser service (extract text from .docx, .pdf, .txt)
- [ ] Create POST /api/humanize/bulk endpoint (multipart upload)
- [ ] Implement queue-based processing (don't block response)
- [ ] Implement progress tracking (polling or SSE)
- [ ] Return processed file in original format
- [ ] Add 10MB file size limit validation
- [ ] Premium+ tier gate
- [ ] Test: upload .docx → humanize → download .docx

### 6.2 Public API
- [ ] Create API key generation utility (hmai_ prefix + 32 bytes)
- [ ] Create API key hash + storage logic
- [ ] Create API key management endpoints (CRUD)
- [ ] Create API key auth middleware (Bearer token verification)
- [ ] Create POST /api/v1/humanize (public API endpoint)
- [ ] Create POST /api/v1/detect (public API endpoint)
- [ ] Add per-key rate limiting (60 req/min)
- [ ] Deduct from user's credit pool
- [ ] Create API documentation page
- [ ] Premium+ tier gate
- [ ] Test: full API key lifecycle and usage

### 6.3 Team Features (Business)
- [ ] Create team CRUD endpoints
- [ ] Create team member invite flow (email invitation)
- [ ] Implement shared credit pool logic
- [ ] Create admin usage dashboard (view all member usage)
- [ ] Implement member removal (revoke access)
- [ ] Enforce 5-seat limit
- [ ] Business tier gate
- [ ] Test: team creation, invite, shared credits

### 6.4 Referral System
- [ ] Generate unique referral codes on user creation
- [ ] Create referral tracking (who referred whom)
- [ ] Award bonus credits (5000 words) when referee upgrades to paid
- [ ] Create referral status page (link, stats)
- [ ] Test: referral flow end-to-end

---

## Phase 7: Polish, Testing & Deployment

### 7.1 Error Handling & Monitoring
- [ ] Set up Sentry (frontend + backend, source maps)
- [ ] Implement global error boundary (src/app/error.tsx)
- [ ] Create 404 page (src/app/not-found.tsx)
- [ ] Add structured logging (request ID, user context)
- [ ] Set up PostHog analytics events
- [ ] Create admin health check endpoint
- [ ] Add alert rules for critical errors

### 7.2 Performance Optimization
- [ ] Implement response streaming for humanization
- [ ] Add context caching for Gemini system prompts
- [ ] Add response caching for short text (< 200 words)
- [ ] Optimize database queries (verify indexes are used)
- [ ] Code-split pages (dynamic imports)
- [ ] Configure image optimization (next/image)
- [ ] Run Lighthouse audit, fix performance issues
- [ ] Test: LCP < 2s, API < 200ms for non-AI endpoints

### 7.3 Security Hardening
- [ ] Configure Content Security Policy headers
- [ ] Configure CORS (restrict to known origins)
- [ ] Audit all API routes for auth middleware
- [ ] Verify RLS policies with cross-user access tests
- [ ] Validate all environment variables at startup
- [ ] Penetration test: prompt injection attempts
- [ ] Rate limit audit (all public endpoints covered)
- [ ] Remove any console.logs or debug code

### 7.4 Legal & Compliance
- [ ] Create Terms of Service page
- [ ] Create Privacy Policy page
- [ ] Create Acceptable Use Policy page
- [ ] Add cookie consent banner (if needed)
- [ ] Add ToS acceptance checkbox on signup
- [ ] Verify GDPR data export includes all user data
- [ ] Verify account deletion removes all PII

### 7.5 Deployment
- [ ] Configure Vercel project (environment variables)
- [ ] Set up production Supabase instance
- [ ] Configure custom domain + SSL
- [ ] Set up Stripe production mode (live keys)
- [ ] Configure Resend production domain
- [ ] Set up Upstash Redis production instance
- [ ] Run Supabase migrations on production
- [ ] Deploy and smoke test all critical paths
- [ ] Set up cron job for monthly credit resets
- [ ] Configure Vercel preview deployments for PRs

### 7.6 Launch Preparation
- [ ] Create demo video / GIF for landing page
- [ ] Write ProductHunt launch copy
- [ ] Set up social media accounts
- [ ] Create onboarding flow (first-time user experience)
- [ ] Add feedback widget (in-app)
- [ ] Load test: simulate 100 concurrent humanizations
- [ ] Final QA pass on all user flows
- [ ] Go live checklist verification

---

## Task Summary

| Phase | Tasks | Est. Hours |
|-------|-------|-----------|
| Phase 1: Setup, DB, Auth | 33 | 25-33 |
| Phase 2: Humanization Engine | 35 | 28-35 |
| Phase 3: Detection & Feedback | 14 | 10-14 |
| Phase 4: Credits & Stripe | 25 | 20-25 |
| Phase 5: Frontend | 31 | 25-31 |
| Phase 6: Advanced Features | 21 | 16-21 |
| Phase 7: Polish & Deploy | 28 | 22-28 |
| **TOTAL** | **187** | **146-187** |

**Estimated calendar time**: 6-8 weeks (1 developer, full-time)
