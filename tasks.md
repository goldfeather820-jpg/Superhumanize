# Implementation Tasks — HumanizeAI (4-Week MVP)

## Document Info
- **Version**: 2.0
- **Last Updated**: 2025-05-19
- **Timeline**: 4 weeks to launch

---

## Responsibility Split

| Owner | Scope |
|-------|-------|
| **You (Kiro)** | Humanization prompts, internal detector, pipeline logic, credit deduction, Stripe webhooks |
| **Lovable** | All UI, auth pages, basic Supabase tables, routing, Stripe checkout UI |
| **Shared** | Database schema, types, constants |

---

## Week 1: Foundation + Humanization Engine

### Day 1-2: Project Setup
- [x] Create Supabase project, obtain keys
- [ ] Write all SQL migrations (users, credits, humanizations, presets, usage_logs, subscriptions)
- [ ] Create database triggers (handle_new_user, updated_at)
- [ ] Create deduct_credits database function
- [ ] Set up Edge Functions project structure (`supabase/functions/`)
- [ ] Create shared constants (brand, plan config, model map)
- [ ] Create .env.example with all required variables
- [ ] Test: signup creates user + credits rows automatically

### Day 2-3: Prompt System (Core Differentiator)
- [x] Create base system prompt template
- [ ] Create Standard mode prompt
- [ ] Create Academic mode prompt (citation preservation)
- [ ] Create Creative mode prompt (high burstiness/perplexity)
- [ ] Create Casual mode prompt (contractions, colloquialisms)
- [ ] Create Formal mode prompt (professional, no contractions)
- [ ] Create Marketing mode prompt (persuasive, benefits-focused)
- [ ] Create Essay mode prompt (thesis-driven)
- [ ] Create Technical mode prompt (code block preservation)
- [ ] Create Light intensity modifier
- [ ] Create Medium intensity modifier
- [ ] Create Aggressive intensity modifier
- [ ] Create Pass 1: Structural rewriting prompt
- [ ] Create Pass 2: Stylistic humanization prompt
- [ ] Create Pass 3: Detector evasion prompt
- [ ] Create prompt builder (composes mode + intensity + pass)
- [ ] Create AI word replacement dictionary

### Day 3-4: Gemini Integration
- [ ] Create Gemini client wrapper with streaming support (Deno)
- [ ] Implement model selection by plan tier
- [ ] Implement automatic fallback (primary → fallback model)
- [ ] Implement exponential backoff on rate limits/errors
- [ ] Implement context caching for system prompts
- [ ] Test: streaming response from Gemini with each model

### Day 4-5: Humanization Pipeline
- [ ] Create text preprocessor (word count, sanitize, detect formatting)
- [ ] Create format preserver (extract markers, re-inject after rewrite)
- [ ] Create proper noun / citation / URL extractor
- [ ] Create pipeline orchestrator (validates → selects model → runs passes)
- [ ] Implement multi-pass logic (1/2/3 passes based on tier)
- [ ] Implement input sanitization (prompt injection prevention)
- [ ] Create output post-processor (verify preservation, clean up)
- [ ] Create Edge Function entry point (`humanize/index.ts`)
- [ ] Implement SSE streaming response format
- [ ] Implement cancellation handling
- [ ] Test: full pipeline Free tier (1 pass, flash-lite, 500 words)
- [ ] Test: full pipeline Pro tier (2 passes, flash, 2000 words)

---

## Week 2: Detection + Feedback Loop + Credits

### Day 6-7: Internal AI Detector
- [ ] Create detector type interface (strategy pattern)
- [ ] Implement perplexity scorer (word predictability analysis)
- [ ] Implement burstiness scorer (sentence length variance)
- [ ] Implement AI phrase density scorer (word frequency matching)
- [ ] Implement repetition pattern scorer
- [ ] Implement sentence uniformity scorer
- [ ] Create composite scoring function (weighted combination)
- [ ] Create per-sentence scoring (flag individual sentences)
- [ ] Create `detect/index.ts` Edge Function entry point
- [ ] Create placeholder files for Originality.ai and ZeroGPT
- [ ] Test: human-written text scores < 20%
- [ ] Test: raw ChatGPT output scores > 70%
- [ ] Test: humanized output scores < 15%

### Day 7-8: Feedback Loop
- [ ] Integrate detector into humanization pipeline
- [ ] Implement auto-retry logic (score > 15%, max 3 attempts)
- [ ] Implement progressive prompt strengthening per retry
- [ ] Implement best-result selection across attempts
- [ ] Send retry status via SSE events
- [ ] Ensure retries don't deduct additional credits
- [ ] Test: pipeline retries and improves scores

### Day 8-9: Credit System
- [ ] Create credit check middleware (validate before processing)
- [ ] Integrate atomic credit deduction into pipeline
- [ ] Implement credit refund on cancellation
- [ ] Create credit balance query (for frontend display)
- [ ] Create usage history query (daily breakdown)
- [ ] Test: insufficient credits rejected
- [ ] Test: successful deduction with bonus-first logic
- [ ] Test: cancelled request refunds credits

### Day 9-10: History & Presets
- [ ] Implement save humanization to database (after successful completion)
- [ ] Create history query (last 50, with pagination)
- [ ] Create history delete function
- [ ] Create preset CRUD operations (Supabase client-side, no Edge Function needed)
- [ ] Enforce 20-preset limit per user
- [ ] Test: history saved and retrievable
- [ ] Test: preset creation and loading

---

## Week 3: Payments + Polish

### Day 11-12: Stripe Integration
- [ ] Create Stripe products/prices in Stripe Dashboard
- [ ] Create `stripe-webhook/index.ts` Edge Function
- [ ] Implement webhook signature verification
- [ ] Handle `checkout.session.completed` → create subscription, upgrade tier
- [ ] Handle `invoice.paid` → reset monthly credits
- [ ] Handle `invoice.payment_failed` → flag account
- [ ] Handle `customer.subscription.updated` → update plan
- [ ] Handle `customer.subscription.deleted` → revert to free
- [ ] Implement idempotent webhook processing
- [ ] Create checkout session creation function (for Lovable to call)
- [ ] Create billing portal session function
- [ ] Test: full subscription lifecycle

### Day 12-13: Credit Pack Purchases
- [ ] Create one-time payment checkout for credit packs
- [ ] Handle one-time payment webhook → add bonus credits
- [ ] Test: buy 10K pack → credits appear immediately

### Day 13-14: Edge Cases & Error Handling
- [ ] Implement graceful Gemini failure handling (timeout, rate limit, error)
- [ ] Implement model fallback on primary failure
- [ ] Add structured error responses to all Edge Functions
- [ ] Add request logging (usage_logs table)
- [ ] Implement rate limiting per user (10/min free, 30/min pro, 60/min premium)
- [ ] Handle concurrent requests (prevent double-deduction race condition)
- [ ] Test: all error codes return correct responses

---

## Week 4: Frontend Handoff + Launch Prep

### Day 15-16: Lovable Frontend Integration
- [ ] Document all Edge Function APIs for Lovable (request/response examples)
- [ ] Create TypeScript types package shared between frontend and Edge Functions
- [ ] Test: Lovable app can call humanize Edge Function and display stream
- [ ] Test: Lovable app displays credit balance correctly
- [ ] Test: Lovable app handles all error codes with appropriate UI

### Day 16-17: Landing & Legal Pages (Lovable)
- [ ] Provide copy/content for landing page sections
- [ ] Provide pricing tier details for pricing page
- [ ] Create Terms of Service content
- [ ] Create Privacy Policy content
- [ ] Create Acceptable Use Policy content

### Day 17-18: Quality & Performance
- [ ] Benchmark: humanization quality vs raw ChatGPT (compare AI scores)
- [ ] Benchmark: humanization speed (target < 30s for 2000 words)
- [ ] Tune prompt templates based on detection results
- [ ] Tune detector weights based on known AI vs human samples
- [ ] Optimize streaming chunk size for smooth UX
- [ ] Test: 10 diverse inputs through full pipeline, all score < 15%

### Day 18-19: Security & Launch
- [ ] Audit: all Edge Functions verify JWT auth
- [ ] Audit: RLS policies prevent cross-user access
- [ ] Audit: no secrets in client-side code
- [ ] Audit: input sanitization prevents prompt injection
- [ ] Set up production Supabase instance
- [ ] Deploy Edge Functions to production
- [ ] Configure custom domain
- [ ] Stripe live mode keys configured
- [ ] Smoke test all critical paths in production
- [ ] Go live 🚀

---

## Task Summary

| Week | Focus | Tasks |
|------|-------|-------|
| Week 1 | Foundation + Engine | ~35 tasks |
| Week 2 | Detection + Credits | ~28 tasks |
| Week 3 | Payments + Polish | ~18 tasks |
| Week 4 | Integration + Launch | ~18 tasks |
| **Total** | | **~99 tasks** |

---

## Post-Launch Backlog (Week 5+)

- [ ] Google OAuth integration
- [ ] Bulk file upload (PDF/DOCX parsing)
- [ ] Public API + API key management
- [ ] Originality.ai detector integration
- [ ] ZeroGPT detector integration
- [ ] Team workspaces (Business tier)
- [ ] Referral system
- [ ] Chrome extension
- [ ] Multi-language UI
- [ ] Plagiarism checker integration
- [ ] Prompt A/B testing framework
- [ ] Usage analytics dashboard (admin)
