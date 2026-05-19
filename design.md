# Technical Architecture — HumanizeAI (MVP)

## Document Info
- **Version**: 2.0 (MVP-scoped, Lovable + Supabase Edge Functions)
- **Last Updated**: 2025-05-19

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     CLIENT (Lovable React + Vite)                     │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────────┐  │
│  │  React SPA  │  │  Supabase    │  │  Stripe.js (Checkout)     │  │
│  │  (Vite)     │  │  Auth Client │  │  (Week 3-4)               │  │
│  └──────┬──────┘  └──────┬───────┘  └────────────┬──────────────┘  │
└─────────┼────────────────┼────────────────────────┼─────────────────┘
          │                │                        │
          ▼                ▼                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     SUPABASE PLATFORM                                 │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐     │
│  │              EDGE FUNCTIONS (Deno)                          │     │
│  │  ┌──────────────┐ ┌──────────────┐ ┌───────────────────┐  │     │
│  │  │  humanize    │ │  detect      │ │  stripe-webhook   │  │     │
│  │  │  (pipeline)  │ │  (scoring)   │ │  (week 3-4)       │  │     │
│  │  └──────┬───────┘ └──────┬───────┘ └───────┬───────────┘  │     │
│  └─────────┼────────────────┼──────────────────┼─────────────┘     │
│            │                │                  │                     │
│  ┌─────────┼────────────────┼──────────────────┼─────────────┐     │
│  │         ▼                ▼                  ▼             │     │
│  │  ┌───────────────────────────────────────────────────┐    │     │
│  │  │         POSTGRES (with Row Level Security)         │    │     │
│  │  │  users | credits | humanizations | presets | ...   │    │     │
│  │  └───────────────────────────────────────────────────┘    │     │
│  │                    DATA LAYER                              │     │
│  └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐    │
│  │  Auth (email)  │  │  Storage       │  │  Realtime          │    │
│  └────────────────┘  └────────────────┘  └────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                                │
│                                                                      │
│  ┌─────────────┐  ┌───────────────┐  ┌───────────────────────┐     │
│  │ Google      │  │  Stripe API   │  │  Resend (Email)       │     │
│  │ Gemini API  │  │  (Week 3-4)   │  │                       │     │
│  └─────────────┘  └───────────────┘  └───────────────────────┘     │
└─────────────────────────────────────────────────────────────────────┘
```

### Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| Lovable for UI | Rapid React + Vite frontend development; handles auth pages, routing, basic Supabase queries |
| Supabase Edge Functions for complex logic | Humanization pipeline, detection, Stripe webhooks — too complex for client-side |
| Shared repo | Single GitHub repo with `/src/` (Lovable React) and `/supabase/functions/` (Edge Functions) |
| No Next.js | Lovable generates React + Vite; Edge Functions handle server-side logic |
| Internal detector only (MVP) | $0 cost; pluggable interface for paid APIs later |
| Streaming via SSE | Edge Functions stream Gemini output; perceived latency < 500ms |

---

## 2. Repository Structure

```
humanize-ai/
├── src/                           # Lovable React app (Vite)
│   ├── components/                # UI components
│   ├── pages/                     # Route pages
│   ├── hooks/                     # Custom hooks
│   ├── lib/                       # Client-side utilities
│   │   ├── supabase.ts           # Supabase client
│   │   └── constants.ts          # Brand constants (BRAND_NAME, etc.)
│   ├── types/                     # TypeScript types
│   └── styles/                    # Tailwind + global styles
├── supabase/
│   ├── functions/                 # Edge Functions (Deno)
│   │   ├── humanize/            # Main humanization pipeline
│   │   │   ├── index.ts         # Entry point (HTTP handler)
│   │   │   ├── pipeline.ts      # Multi-pass orchestrator
│   │   │   ├── prompts/         # Prompt template system
│   │   │   │   ├── base-system.ts
│   │   │   │   ├── modes/
│   │   │   │   │   ├── standard.ts
│   │   │   │   │   ├── academic.ts
│   │   │   │   │   ├── creative.ts
│   │   │   │   │   ├── casual.ts
│   │   │   │   │   ├── formal.ts
│   │   │   │   │   ├── marketing.ts
│   │   │   │   │   ├── essay.ts
│   │   │   │   │   └── technical.ts
│   │   │   │   ├── intensities/
│   │   │   │   │   ├── light.ts
│   │   │   │   │   ├── medium.ts
│   │   │   │   │   └── aggressive.ts
│   │   │   │   └── passes/
│   │   │   │       ├── pass-1-structural.ts
│   │   │   │       ├── pass-2-stylistic.ts
│   │   │   │       └── pass-3-evasion.ts
│   │   │   ├── text-processor.ts # Input sanitization + format preservation
│   │   │   ├── gemini-client.ts  # Gemini API wrapper with fallback
│   │   │   └── types.ts
│   │   ├── detect/              # AI detection scoring
│   │   │   ├── index.ts
│   │   │   ├── internal.ts     # Heuristic detector (MVP)
│   │   │   ├── originality.ts  # Placeholder (post-launch)
│   │   │   ├── zerogpt.ts      # Placeholder (post-launch)
│   │   │   └── types.ts
│   │   ├── credits/             # Credit operations
│   │   │   └── index.ts
│   │   └── stripe-webhook/      # Stripe webhook handler (week 3-4)
│   │       └── index.ts
│   ├── migrations/              # SQL migrations
│   │   ├── 001_users.sql
│   │   ├── 002_credits.sql
│   │   ├── 003_humanizations.sql
│   │   ├── 004_presets.sql
│   │   ├── 005_subscriptions.sql
│   │   ├── 006_usage_logs.sql
│   │   └── 007_functions_triggers.sql
│   ├── seed.sql
│   └── config.toml
├── .env.example
├── .kiro/steering/
├── requirements.md
├── design.md
└── tasks.md
```

---

## 3. Humanization Pipeline Flow

```
┌──────────┐     ┌───────────┐     ┌──────────┐     ┌──────────┐
│  Input   │────▶│ Validate  │────▶│  Check   │────▶│  Select  │
│  Text    │     │ & Sanitize│     │ Credits  │     │  Model   │
└──────────┘     └───────────┘     └──────────┘     └────┬─────┘
                                                          │
                    ┌─────────────────────────────────────┘
                    ▼
            ┌───────────────┐
            │   Pass 1:     │
            │  Structural   │──────────────────────────────┐
            │  Rewriting    │                              │
            └───────┬───────┘                              │
                    │ (Pro+ only)                           │
                    ▼                                       │
            ┌───────────────┐                              │
            │   Pass 2:     │                              │
            │  Stylistic    │──────────────────────┐       │
            │  Humanization │                      │       │
            └───────┬───────┘                      │       │
                    │ (Premium only)                │       │
                    ▼                               │       │
            ┌───────────────┐                      │       │
            │   Pass 3:     │                      │       │
            │  Detector     │                      │       │
            │  Evasion      │                      │       │
            └───────┬───────┘                      │       │
                    │                              │       │
                    ▼                              ▼       ▼
            ┌───────────────┐              ┌─────────────────┐
            │  Internal AI  │◀─────────────│  Best Result    │
            │  Detection    │              │  Selection      │
            └───────┬───────┘              └─────────────────┘
                    │                              ▲
                    ▼                              │
            ┌───────────────┐                     │
            │  Score > 15%  │──── YES ────────────┘
            │  & retries<3? │     (re-humanize with stronger params)
            └───────┬───────┘
                    │ NO
                    ▼
            ┌───────────────┐     ┌───────────────┐
            │  Deduct       │────▶│  Return       │
            │  Credits      │     │  Result + Score│
            └───────────────┘     └───────────────┘
```

---

## 4. Authentication Flow

```
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  User    │────▶│ Supabase  │────▶│   Verify     │────▶│  Create   │
│  Signup  │     │ Auth      │     │   Email      │     │  Session  │
└──────────┘     └───────────┘     └──────────────┘     └─────┬─────┘
                                                               │
                                                               ▼
┌──────────────────────────────────────────────────────────────────┐
│  Database Trigger (on auth.users INSERT):                         │
│  - INSERT into public.users (plan: 'free')                       │
│  - INSERT into public.credits (limit: 500, used: 0)              │
└──────────────────────────────────────────────────────────────────┘
```

**Client-side auth** (handled by Lovable):
1. Supabase Auth UI for signup/login/reset
2. Auth state managed via `supabase.auth.onAuthStateChange()`
3. JWT automatically included in Edge Function calls via `supabase.functions.invoke()`
4. RLS policies enforce data isolation

---

## 5. Payment Flow (Week 3-4)

```
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  User    │────▶│ Call Edge │────▶│   Stripe     │────▶│  Payment  │
│  Clicks  │     │ Function  │     │   Checkout   │     │  Success  │
│  Upgrade │     │ (get URL) │     │   Page       │     │           │
└──────────┘     └───────────┘     └──────────────┘     └─────┬─────┘
                                                               │
                                                               ▼
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  Update  │◀────│  Process  │◀────│  Edge Fn:    │◀────│  Stripe   │
│  DB      │     │  Event    │     │  stripe-     │     │  Webhook  │
│          │     │           │     │  webhook     │     │           │
└──────────┘     └───────────┘     └──────────────┘     └───────────┘
```

---

## 6. Edge Function API Specifications

### POST /functions/v1/humanize

**Description**: Main humanization endpoint (streaming SSE)

**Auth**: Supabase JWT (via `Authorization: Bearer <token>`)

**Request**:
```json
{
  "text": "string (required)",
  "mode": "standard | academic | creative | casual | formal | marketing | essay | technical",
  "intensity": "light | medium | aggressive"
}
```

**Response**: Server-Sent Events stream
```
event: status
data: {"message": "Starting humanization...", "pass": 1, "total_passes": 2}

event: token
data: {"text": "The "}

event: token
data: {"text": "results "}

event: status
data: {"message": "Running AI detection...", "pass": 2, "total_passes": 2}

event: score
data: {"ai_score": 8.5, "details": {"perplexity": 12.3, "burstiness": 0.78}}

event: done
data: {"id": "uuid", "ai_score": 8.5, "credits_used": 500, "credits_remaining": 49500, "passes_used": 2, "processing_time_ms": 4200}

event: error
data: {"code": "CREDITS_EXCEEDED", "message": "Insufficient credits"}
```

### POST /functions/v1/detect

**Description**: Run AI detection on text (standalone)

**Request**:
```json
{
  "text": "string (required)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "ai_score": 72.5,
    "provider": "internal",
    "details": {
      "perplexity_score": 15.2,
      "burstiness_score": 0.34,
      "ai_phrase_density": 0.12,
      "repetition_score": 0.08,
      "sentence_uniformity": 0.67
    },
    "sentence_scores": [
      {"text": "...", "score": 5.2, "flags": ["low_perplexity"]},
      {"text": "...", "score": 78.1, "flags": ["ai_phrase", "uniform_length"]}
    ]
  }
}
```

### POST /functions/v1/credits/deduct

**Description**: Atomically deduct credits (called internally by humanize)

**Request**:
```json
{
  "user_id": "uuid",
  "words": 500
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "credits_remaining": 49500,
    "monthly_used": 500,
    "bonus_remaining": 10000
  }
}
```

### Error Codes

| Code | Status | Message |
|------|--------|---------|
| `AUTH_REQUIRED` | 401 | Authentication required |
| `CREDITS_EXCEEDED` | 402 | Insufficient credits. Upgrade your plan. |
| `WORD_LIMIT_EXCEEDED` | 400 | Text exceeds plan limit (X words max) |
| `INVALID_MODE` | 400 | Mode not available on your plan |
| `RATE_LIMITED` | 429 | Too many requests. Try again in X seconds. |
| `AI_PROVIDER_ERROR` | 502 | AI service temporarily unavailable |
| `INTERNAL_ERROR` | 500 | Unexpected error occurred |

---

## 7. Database Schema (SQL)

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS
-- ============================================
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  plan_tier TEXT NOT NULL DEFAULT 'free'
    CHECK (plan_tier IN ('free', 'pro', 'premium')),
  stripe_customer_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_users_plan ON users(plan_tier);

-- ============================================
-- CREDITS
-- ============================================
CREATE TABLE public.credits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  words_used_this_month INTEGER NOT NULL DEFAULT 0,
  words_limit INTEGER NOT NULL DEFAULT 500,
  bonus_credits INTEGER NOT NULL DEFAULT 0,
  reset_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- SUBSCRIPTIONS (Week 3-4)
-- ============================================
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'past_due', 'canceled', 'incomplete')),
  plan TEXT NOT NULL CHECK (plan IN ('pro', 'premium')),
  interval TEXT NOT NULL CHECK (interval IN ('month', 'year')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- HUMANIZATIONS
-- ============================================
CREATE TABLE public.humanizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  original_text TEXT NOT NULL,
  humanized_text TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'standard',
  intensity TEXT NOT NULL DEFAULT 'medium',
  passes_used INTEGER NOT NULL DEFAULT 1,
  ai_score_before DECIMAL(5,2),
  ai_score_after DECIMAL(5,2),
  word_count INTEGER NOT NULL,
  model_used TEXT NOT NULL,
  processing_time_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_humanizations_user_created
  ON humanizations(user_id, created_at DESC);

-- ============================================
-- PRESETS
-- ============================================
CREATE TABLE public.presets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'standard',
  intensity TEXT NOT NULL DEFAULT 'medium',
  custom_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- ============================================
-- USAGE LOGS
-- ============================================
CREATE TABLE public.usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  humanization_id UUID REFERENCES public.humanizations(id) ON DELETE SET NULL,
  words_processed INTEGER NOT NULL DEFAULT 0,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  model_used TEXT,
  cost_estimate DECIMAL(10,6) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_logs_user_created
  ON usage_logs(user_id, created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE humanizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;

-- Users: read/update own
CREATE POLICY users_select ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY users_update ON users FOR UPDATE USING (auth.uid() = id);

-- Credits: read own
CREATE POLICY credits_select ON credits FOR SELECT USING (auth.uid() = user_id);

-- Subscriptions: read own
CREATE POLICY subs_select ON subscriptions FOR SELECT USING (auth.uid() = user_id);

-- Humanizations: full CRUD own (limit 50 rows for free display)
CREATE POLICY hum_select ON humanizations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY hum_insert ON humanizations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY hum_delete ON humanizations FOR DELETE USING (auth.uid() = user_id);

-- Presets: full CRUD own
CREATE POLICY presets_select ON presets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY presets_insert ON presets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY presets_update ON presets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY presets_delete ON presets FOR DELETE USING (auth.uid() = user_id);

-- Usage logs: read own
CREATE POLICY logs_select ON usage_logs FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Atomic credit deduction
CREATE OR REPLACE FUNCTION deduct_credits(p_user_id UUID, p_words INTEGER)
RETURNS JSON AS $$
DECLARE
  v_monthly_remaining INTEGER;
  v_bonus INTEGER;
  v_deduct_bonus INTEGER;
  v_deduct_monthly INTEGER;
BEGIN
  SELECT (words_limit - words_used_this_month), bonus_credits
  INTO v_monthly_remaining, v_bonus
  FROM credits WHERE user_id = p_user_id FOR UPDATE;

  IF (v_monthly_remaining + v_bonus) < p_words THEN
    RETURN json_build_object('success', false, 'error', 'CREDITS_EXCEEDED');
  END IF;

  v_deduct_bonus := LEAST(p_words, v_bonus);
  v_deduct_monthly := p_words - v_deduct_bonus;

  UPDATE credits
  SET bonus_credits = bonus_credits - v_deduct_bonus,
      words_used_this_month = words_used_this_month + v_deduct_monthly,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  RETURN json_build_object(
    'success', true,
    'monthly_used', words_used_this_month + v_deduct_monthly,
    'bonus_remaining', bonus_credits - v_deduct_bonus,
    'total_remaining', (words_limit - words_used_this_month - v_deduct_monthly) + (bonus_credits - v_deduct_bonus)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-create user record on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');

  INSERT INTO public.credits (user_id, words_limit, words_used_this_month)
  VALUES (NEW.id, 500, 0);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER credits_updated BEFORE UPDATE ON credits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subs_updated BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER presets_updated BEFORE UPDATE ON presets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## 8. Model Selection & Fallback

```typescript
type PlanTier = 'free' | 'pro' | 'premium';

const MODEL_MAP: Record<PlanTier, string[]> = {
  free:    ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'],
  pro:     ['gemini-2.5-flash', 'gemini-2.5-flash-lite'],
  premium: ['gemini-2.5-pro', 'gemini-2.5-flash'],
};

// Primary model + fallback (one tier down)
function getModels(plan: PlanTier): { primary: string; fallback: string } {
  const models = MODEL_MAP[plan];
  return { primary: models[0], fallback: models[1] };
}

const PLAN_CONFIG: Record<PlanTier, { maxWords: number; maxPasses: number; modes: string[] }> = {
  free: {
    maxWords: 500,
    maxPasses: 1,
    modes: ['standard', 'casual', 'formal'],
  },
  pro: {
    maxWords: 2000,
    maxPasses: 2,
    modes: ['standard', 'academic', 'creative', 'casual', 'formal', 'marketing', 'essay', 'technical'],
  },
  premium: {
    maxWords: 10000,
    maxPasses: 3,
    modes: ['standard', 'academic', 'creative', 'casual', 'formal', 'marketing', 'essay', 'technical'],
  },
};
```

---

## 9. Internal AI Detector (Heuristic)

The internal detector scores text 0-100% AI probability based on 5 signals:

| Signal | Weight | What it measures |
|--------|--------|-----------------|
| Perplexity | 25% | How predictable word choices are (lower = more AI-like) |
| Burstiness | 25% | Variance in sentence length (lower variance = more AI-like) |
| AI Phrase Density | 20% | Frequency of known AI-favorite words/phrases |
| Repetition Patterns | 15% | Repeated structures, parallel constructions |
| Sentence Uniformity | 15% | How similar sentence lengths are to each other |

**Scoring formula**:
```
ai_score = (perplexity_signal * 0.25) +
           (burstiness_signal * 0.25) +
           (ai_phrase_signal * 0.20) +
           (repetition_signal * 0.15) +
           (uniformity_signal * 0.15)
```

Each signal normalized to 0-100 scale. Pluggable interface allows swapping in Originality.ai or ZeroGPT post-launch.

---

## 10. Cost Optimization

| Strategy | Savings | Implementation |
|----------|---------|----------------|
| Gemini context caching | ~90% on input tokens | Cache system prompt per session |
| Model tiering | Variable | Free tier uses cheapest model |
| Hard credit caps | Prevents runaway | Atomic deduction before processing |
| Streaming | $0 (UX) | Perceived latency < 500ms |
| Internal detector | 100% (vs paid APIs) | Heuristic-based, $0 per check |
| Exponential backoff | Prevents rate limit costs | Retry with delay on 429s |

**Estimated costs per 1K words**:
- Free (flash-lite): ~$0.0001
- Pro (flash): ~$0.0004
- Premium (pro): ~$0.005

---

## 11. Environment Variables

```env
# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Google Gemini
GEMINI_API_KEY=AIza...

# Stripe (Week 3-4)
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_MONTHLY_PRICE_ID=price_...
STRIPE_PRO_ANNUAL_PRICE_ID=price_...
STRIPE_PREMIUM_MONTHLY_PRICE_ID=price_...
STRIPE_PREMIUM_ANNUAL_PRICE_ID=price_...

# Email (optional MVP)
RESEND_API_KEY=re_...

# Brand (single source of truth)
BRAND_NAME=HumanizeAI
BRAND_DOMAIN=humanizeai.com
```

---

## 12. Security

- **Auth**: Supabase JWT verification in every Edge Function
- **RLS**: All tables enforce user isolation at database level
- **Input sanitization**: Strip prompt injection patterns before Gemini calls
- **Rate limiting**: Supabase built-in + custom per-user tracking
- **No secrets client-side**: All API keys only in Edge Functions
- **CORS**: Restricted to app domain
- **Credit caps**: Hard limits prevent abuse even with valid auth
