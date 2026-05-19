# Technical Architecture — HumanizeAI

## Document Info
- **Version**: 1.0
- **Last Updated**: 2025-05-19

---

## 1. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser)                             │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────────┐  │
│  │  Next.js    │  │  Supabase    │  │  Stripe.js (Checkout)     │  │
│  │  React App  │  │  Auth Client │  │                           │  │
│  └──────┬──────┘  └──────┬───────┘  └────────────┬──────────────┘  │
└─────────┼────────────────┼────────────────────────┼─────────────────┘
          │                │                        │
          ▼                ▼                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        VERCEL EDGE NETWORK                           │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                  Next.js API Routes                          │    │
│  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────────────────┐  │    │
│  │  │/humanize │ │/detect   │ │/stripe │ │/api/v1 (Public) │  │    │
│  │  └────┬─────┘ └────┬─────┘ └───┬────┘ └───────┬─────────┘  │    │
│  └───────┼─────────────┼──────────┼──────────────┼─────────────┘    │
└──────────┼─────────────┼──────────┼──────────────┼──────────────────┘
           │             │          │              │
     ┌─────┼─────────────┼──────────┼──────────────┼─────┐
     │     ▼             ▼          ▼              ▼     │
     │  ┌────────────────────────────────────────────┐   │
     │  │           SERVICE LAYER                     │   │
     │  │  ┌────────────┐  ┌──────────┐  ┌────────┐ │   │
     │  │  │ Humanizer  │  │ Detector │  │ Credit │ │   │
     │  │  │ Service    │  │ Service  │  │ Service│ │   │
     │  │  └─────┬──────┘  └────┬─────┘  └───┬────┘ │   │
     │  └────────┼──────────────┼─────────────┼──────┘   │
     └───────────┼──────────────┼─────────────┼──────────┘
                 │              │             │
    ┌────────────┼──────────────┼─────────────┼────────────────┐
    │            ▼              ▼             ▼                 │
    │  ┌─────────────┐  ┌──────────┐  ┌───────────────┐       │
    │  │ Google      │  │ ZeroGPT  │  │  Supabase     │       │
    │  │ Gemini API  │  │ API      │  │  (Postgres)   │       │
    │  └─────────────┘  ├──────────┤  └───────────────┘       │
    │                   │Originality│                           │
    │  ┌─────────────┐  │.ai API   │  ┌───────────────┐       │
    │  │ Upstash     │  └──────────┘  │  Stripe API   │       │
    │  │ Redis       │                 └───────────────┘       │
    │  └─────────────┘                                         │
    │                   ┌──────────┐   ┌───────────────┐       │
    │                   │ Resend   │   │  PostHog      │       │
    │                   │ (Email)  │   │  (Analytics)  │       │
    │                   └──────────┘   └───────────────┘       │
    │                                                          │
    │              EXTERNAL SERVICES                            │
    └──────────────────────────────────────────────────────────┘
```


---

## 2. Humanization Pipeline Flow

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
            │   AI Score    │◀─────────────│  Best Result    │
            │   Detection   │              │  Selection      │
            └───────┬───────┘              └─────────────────┘
                    │                              ▲
                    ▼                              │
            ┌───────────────┐                     │
            │  Score > 15%  │──── YES ────────────┘
            │  & retries<3? │     (re-humanize)
            └───────┬───────┘
                    │ NO
                    ▼
            ┌───────────────┐
            │  Return       │
            │  Result       │
            └───────────────┘
```

---

## 3. Authentication Flow

```
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  User    │────▶│ Supabase  │────▶│   Verify     │────▶│  Create   │
│  Signup  │     │ Auth      │     │   Email      │     │  Session  │
└──────────┘     └───────────┘     └──────────────┘     └─────┬─────┘
                                                               │
                                                               ▼
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  Init DB │◀────│  Webhook  │◀────│  Auth Event  │◀────│ Supabase  │
│  Records │     │  Handler  │     │  Trigger     │     │ Auth Hook │
└──────────┘     └───────────┘     └──────────────┘     └───────────┘
     │
     ▼
┌────────────────────────────────────────────┐
│  Creates:                                   │
│  - users row (plan: 'free')                │
│  - credits row (limit: 500, used: 0)       │
│  - Sends welcome email via Resend          │
└────────────────────────────────────────────┘
```

**JWT Flow (every authenticated request)**:
1. Client sends JWT in Authorization header (or cookie)
2. Middleware verifies JWT with Supabase
3. Extracts user_id from JWT claims
4. Passes user context to API route handler
5. RLS policies enforce data access automatically

---

## 4. Payment Flow

```
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  User    │────▶│ Create    │────▶│   Stripe     │────▶│  Payment  │
│  Selects │     │ Checkout  │     │   Checkout   │     │  Success  │
│  Plan    │     │ Session   │     │   Page       │     │           │
└──────────┘     └───────────┘     └──────────────┘     └─────┬─────┘
                                                               │
                                                               ▼
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌───────────┐
│  Update  │◀────│  Process  │◀────│   Webhook    │◀────│  Stripe   │
│  User    │     │  Event    │     │   Received   │     │  Sends    │
│  Credits │     │           │     │              │     │  Event    │
└──────────┘     └───────────┘     └──────────────┘     └───────────┘
```

**Webhook Events Handled**:
| Event | Action |
|-------|--------|
| `checkout.session.completed` | Create subscription, upgrade user tier, set credits |
| `invoice.paid` | Reset monthly credits, extend subscription period |
| `invoice.payment_failed` | Send dunning email, start grace period |
| `customer.subscription.updated` | Update plan tier, adjust credits |
| `customer.subscription.deleted` | Revert to Free tier, reset credits to 500 |


---

## 5. API Endpoint Specifications

### 5.1 Humanization Endpoints

#### POST /api/humanize/run
**Description**: Humanize text (non-streaming)

**Request**:
```json
{
  "text": "string (required, max 10000 words)",
  "mode": "standard | academic | creative | casual | formal | marketing | essay | technical",
  "intensity": "light | medium | aggressive",
  "detect_after": true
}
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "humanized_text": "string",
    "original_word_count": 500,
    "humanized_word_count": 485,
    "mode": "academic",
    "intensity": "medium",
    "passes_used": 2,
    "ai_score_before": null,
    "ai_score_after": 8.5,
    "model_used": "gemini-2.5-flash",
    "credits_used": 500,
    "credits_remaining": 49500,
    "processing_time_ms": 4200
  }
}
```

**Errors**:
| Code | Status | Message |
|------|--------|---------|
| CREDITS_EXCEEDED | 402 | Insufficient credits. Upgrade or purchase a credit pack. |
| WORD_LIMIT_EXCEEDED | 400 | Text exceeds your plan's word limit (2000 words). |
| INVALID_MODE | 400 | Mode 'xyz' is not available on your plan. |
| RATE_LIMITED | 429 | Rate limit exceeded. Retry after X seconds. |

#### POST /api/humanize/stream
**Description**: Humanize text with streaming response (SSE)

**Request**: Same as `/api/humanize/run`

**Response**: Server-Sent Events stream
```
event: token
data: {"text": "The "}

event: token
data: {"text": "results "}

event: score
data: {"ai_score": 8.5}

event: done
data: {"id": "uuid", "credits_used": 500, "credits_remaining": 49500}
```

#### POST /api/humanize/bulk
**Description**: Upload file for bulk humanization (Premium+)

**Request**: `multipart/form-data`
- `file`: .txt, .docx, or .pdf (max 10MB)
- `mode`: writing mode
- `intensity`: intensity level

**Response (202)**:
```json
{
  "success": true,
  "data": {
    "job_id": "uuid",
    "status": "queued",
    "estimated_words": 5000,
    "estimated_time_seconds": 60
  }
}
```

### 5.2 Detection Endpoints

#### POST /api/detect
**Description**: Run AI detection on text

**Request**:
```json
{
  "text": "string (required)",
  "provider": "internal | zerogpt | originality"
}
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "ai_score": 12.5,
    "provider": "zerogpt",
    "sentences": [
      {"text": "...", "score": 5.2},
      {"text": "...", "score": 78.1}
    ],
    "cached": false
  }
}
```

### 5.3 Credit Endpoints

#### GET /api/credits
**Description**: Get current credit balance

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "monthly_limit": 50000,
    "monthly_used": 12500,
    "monthly_remaining": 37500,
    "bonus_credits": 10000,
    "total_available": 47500,
    "reset_date": "2025-06-19T00:00:00Z",
    "plan": "pro"
  }
}
```

#### GET /api/credits/usage
**Description**: Get usage history

**Query params**: `?period=7d|30d|90d`

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "period": "30d",
    "total_words": 25000,
    "daily_breakdown": [
      {"date": "2025-05-19", "words": 1200},
      {"date": "2025-05-18", "words": 800}
    ]
  }
}
```

### 5.4 History Endpoints

#### GET /api/history
**Description**: List humanization history (Pro+)

**Query params**: `?page=1&limit=20&mode=academic&from=2025-05-01&to=2025-05-19`

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "original_preview": "First 100 chars...",
        "humanized_preview": "First 100 chars...",
        "mode": "academic",
        "intensity": "medium",
        "ai_score_after": 8.5,
        "word_count": 500,
        "created_at": "2025-05-19T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 87,
      "total_pages": 5
    }
  }
}
```

#### GET /api/history/[id]
**Description**: Get full humanization record

#### DELETE /api/history/[id]
**Description**: Delete a humanization record

### 5.5 Preset Endpoints

#### GET /api/presets
**Description**: List user presets

#### POST /api/presets
**Request**:
```json
{
  "name": "My Academic Preset",
  "mode": "academic",
  "intensity": "medium",
  "custom_instructions": "Preserve all APA citations"
}
```

#### PUT /api/presets/[id]
**Description**: Update a preset

#### DELETE /api/presets/[id]
**Description**: Delete a preset

### 5.6 Stripe Endpoints

#### POST /api/stripe/checkout
**Request**:
```json
{
  "plan": "pro | premium | business",
  "interval": "month | year",
  "credit_pack": null
}
```
**Response**: `{ "url": "https://checkout.stripe.com/..." }`

#### POST /api/stripe/portal
**Response**: `{ "url": "https://billing.stripe.com/..." }`

#### POST /api/stripe/webhook
**Description**: Stripe webhook receiver (no auth, signature verified)

### 5.7 User Endpoints

#### GET /api/user
**Description**: Get user profile

#### PUT /api/user
**Request**:
```json
{
  "name": "New Name",
  "avatar_url": "https://..."
}
```

#### GET /api/user/export
**Description**: Request GDPR data export (triggers async job)

### 5.8 Public API (v1)

#### POST /api/v1/humanize
**Auth**: Bearer API key
**Request/Response**: Same as /api/humanize/run

#### POST /api/v1/detect
**Auth**: Bearer API key
**Request/Response**: Same as /api/detect


---

## 6. Database Schema

### SQL CREATE Statements

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'premium', 'business')),
  stripe_customer_id TEXT UNIQUE,
  referral_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  referred_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ -- Soft delete for 30-day recovery
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_stripe_customer ON users(stripe_customer_id);
CREATE INDEX idx_users_plan_tier ON users(plan_tier);

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'canceled', 'incomplete', 'trialing')),
  plan TEXT NOT NULL CHECK (plan IN ('pro', 'premium', 'business')),
  interval TEXT NOT NULL CHECK (interval IN ('month', 'year')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- ============================================
-- CREDITS TABLE
-- ============================================
CREATE TABLE credits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  words_used_this_month INTEGER NOT NULL DEFAULT 0,
  words_limit INTEGER NOT NULL DEFAULT 500,
  bonus_credits INTEGER NOT NULL DEFAULT 0,
  reset_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_credits_user ON credits(user_id);
CREATE INDEX idx_credits_reset ON credits(reset_date);

-- ============================================
-- HUMANIZATIONS TABLE
-- ============================================
CREATE TABLE humanizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

CREATE INDEX idx_humanizations_user ON humanizations(user_id);
CREATE INDEX idx_humanizations_created ON humanizations(created_at DESC);
CREATE INDEX idx_humanizations_user_created ON humanizations(user_id, created_at DESC);

-- ============================================
-- PRESETS TABLE
-- ============================================
CREATE TABLE presets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'standard',
  intensity TEXT NOT NULL DEFAULT 'medium',
  custom_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT max_presets_per_user UNIQUE (user_id, name)
);

CREATE INDEX idx_presets_user ON presets(user_id);

-- ============================================
-- API KEYS TABLE
-- ============================================
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL,
  key_prefix TEXT NOT NULL, -- First 8 chars for identification
  name TEXT NOT NULL DEFAULT 'Default',
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);

-- ============================================
-- USAGE LOGS TABLE
-- ============================================
CREATE TABLE usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  humanization_id UUID REFERENCES humanizations(id) ON DELETE SET NULL,
  endpoint TEXT NOT NULL,
  words_processed INTEGER NOT NULL DEFAULT 0,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  model_used TEXT,
  cost_estimate DECIMAL(10,6) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_logs_user ON usage_logs(user_id);
CREATE INDEX idx_usage_logs_created ON usage_logs(created_at);
CREATE INDEX idx_usage_logs_user_created ON usage_logs(user_id, created_at DESC);

-- ============================================
-- REFERRALS TABLE
-- ============================================
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referred_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rewarded')),
  reward_credits INTEGER NOT NULL DEFAULT 5000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX idx_referrals_referred ON referrals(referred_id);

-- ============================================
-- TEAMS TABLE (Business tier)
-- ============================================
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);

CREATE INDEX idx_team_members_team ON team_members(team_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE humanizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Users: can read/update own row
CREATE POLICY users_select ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY users_update ON users FOR UPDATE USING (auth.uid() = id);

-- Subscriptions: can read own
CREATE POLICY subscriptions_select ON subscriptions FOR SELECT USING (auth.uid() = user_id);

-- Credits: can read own
CREATE POLICY credits_select ON credits FOR SELECT USING (auth.uid() = user_id);

-- Humanizations: full CRUD on own
CREATE POLICY humanizations_select ON humanizations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY humanizations_insert ON humanizations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY humanizations_delete ON humanizations FOR DELETE USING (auth.uid() = user_id);

-- Presets: full CRUD on own
CREATE POLICY presets_select ON presets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY presets_insert ON presets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY presets_update ON presets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY presets_delete ON presets FOR DELETE USING (auth.uid() = user_id);

-- API Keys: full CRUD on own
CREATE POLICY api_keys_select ON api_keys FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY api_keys_insert ON api_keys FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY api_keys_update ON api_keys FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY api_keys_delete ON api_keys FOR DELETE USING (auth.uid() = user_id);

-- Usage logs: read own
CREATE POLICY usage_logs_select ON usage_logs FOR SELECT USING (auth.uid() = user_id);

-- Referrals: read own (as referrer or referred)
CREATE POLICY referrals_select ON referrals FOR SELECT
  USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

-- Teams: members can read
CREATE POLICY teams_select ON teams FOR SELECT
  USING (id IN (SELECT team_id FROM team_members WHERE user_id = auth.uid()));
CREATE POLICY teams_update ON teams FOR UPDATE
  USING (owner_id = auth.uid());

-- Team members: team members can read team roster
CREATE POLICY team_members_select ON team_members FOR SELECT
  USING (team_id IN (SELECT team_id FROM team_members WHERE user_id = auth.uid()));

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER credits_updated_at BEFORE UPDATE ON credits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER presets_updated_at BEFORE UPDATE ON presets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Function to deduct credits atomically
CREATE OR REPLACE FUNCTION deduct_credits(p_user_id UUID, p_words INTEGER)
RETURNS BOOLEAN AS $$
DECLARE
  v_monthly_remaining INTEGER;
  v_bonus INTEGER;
  v_total INTEGER;
  v_deduct_from_bonus INTEGER;
  v_deduct_from_monthly INTEGER;
BEGIN
  SELECT (words_limit - words_used_this_month), bonus_credits
  INTO v_monthly_remaining, v_bonus
  FROM credits WHERE user_id = p_user_id FOR UPDATE;

  v_total := v_monthly_remaining + v_bonus;

  IF v_total < p_words THEN
    RETURN FALSE;
  END IF;

  -- Deduct from bonus first, then monthly
  v_deduct_from_bonus := LEAST(p_words, v_bonus);
  v_deduct_from_monthly := p_words - v_deduct_from_bonus;

  UPDATE credits
  SET bonus_credits = bonus_credits - v_deduct_from_bonus,
      words_used_this_month = words_used_this_month + v_deduct_from_monthly
  WHERE user_id = p_user_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Function to reset monthly credits
CREATE OR REPLACE FUNCTION reset_monthly_credits()
RETURNS void AS $$
BEGIN
  UPDATE credits
  SET words_used_this_month = 0,
      reset_date = NOW() + INTERVAL '30 days'
  WHERE reset_date <= NOW();
END;
$$ LANGUAGE plpgsql;
```


---

## 7. Error Handling Strategy

### Error Code Registry

```typescript
export const ERROR_CODES = {
  // Auth (1xx)
  AUTH_REQUIRED: { status: 401, message: "Authentication required" },
  AUTH_INVALID_TOKEN: { status: 401, message: "Invalid or expired token" },
  AUTH_FORBIDDEN: { status: 403, message: "You don't have permission for this action" },

  // Validation (4xx)
  VALIDATION_FAILED: { status: 400, message: "Request validation failed" },
  WORD_LIMIT_EXCEEDED: { status: 400, message: "Text exceeds your plan's word limit" },
  INVALID_MODE: { status: 400, message: "Selected mode not available on your plan" },
  INVALID_FILE_TYPE: { status: 400, message: "Unsupported file type" },
  FILE_TOO_LARGE: { status: 400, message: "File exceeds 10MB limit" },

  // Credits (402)
  CREDITS_EXCEEDED: { status: 402, message: "Insufficient credits" },
  PLAN_REQUIRED: { status: 402, message: "This feature requires a paid plan" },

  // Rate Limiting (429)
  RATE_LIMITED: { status: 429, message: "Too many requests" },

  // Not Found (404)
  NOT_FOUND: { status: 404, message: "Resource not found" },

  // Conflict (409)
  ALREADY_EXISTS: { status: 409, message: "Resource already exists" },

  // Server (5xx)
  INTERNAL_ERROR: { status: 500, message: "An unexpected error occurred" },
  AI_PROVIDER_ERROR: { status: 502, message: "AI service temporarily unavailable" },
  DETECTOR_ERROR: { status: 502, message: "Detection service temporarily unavailable" },
  PAYMENT_ERROR: { status: 502, message: "Payment service error" },
} as const;
```

### Error Handling Flow

1. **API Route** catches error → maps to error code → returns structured response
2. **Client** receives error → shows user-friendly message + action (retry, upgrade, etc.)
3. **Sentry** captures error with context (user ID, request ID, stack trace)
4. **Critical errors** trigger alerts (Slack/PagerDuty)

### Retry Strategy

| Operation | Retries | Backoff | Timeout |
|-----------|---------|---------|---------|
| Gemini API | 3 | Exponential (1s, 2s, 4s) | 30s |
| Detection API | 2 | Linear (2s, 4s) | 10s |
| Stripe API | 3 | Exponential (1s, 2s, 4s) | 15s |
| Supabase | 2 | Linear (500ms, 1s) | 5s |
| Redis | 1 | None | 2s |

---

## 8. Model Selection Logic

```typescript
function selectModel(userPlan: PlanTier): GeminiModel {
  switch (userPlan) {
    case 'free':
      return 'gemini-2.5-flash-lite';
    case 'pro':
      return 'gemini-2.5-flash';
    case 'premium':
    case 'business':
      return 'gemini-2.5-pro';
  }
}

function getMaxPasses(userPlan: PlanTier): number {
  switch (userPlan) {
    case 'free': return 1;
    case 'pro': return 2;
    case 'premium':
    case 'business': return 3;
  }
}

function getWordLimit(userPlan: PlanTier): number {
  switch (userPlan) {
    case 'free': return 500;
    case 'pro': return 2000;
    case 'premium':
    case 'business': return 10000;
  }
}
```

---

## 9. Cost Optimization Strategies

### Gemini Context Caching

System prompts are cached for 90% cost reduction on input tokens:
- Cache the base system prompt + mode-specific prompt
- Cache TTL: 1 hour (sufficient for session)
- Cache invalidated on prompt template updates

### Batch API for Bulk

For bulk file processing (Premium+):
- Collect all paragraphs from uploaded document
- Send as batch request (50% discount)
- Results reassembled maintaining document order

### Response Caching

Cache humanized results for identical inputs:
- Key: hash(text + mode + intensity + model)
- TTL: 24 hours
- Only for texts < 200 words (common short phrases)
- Saves both cost and latency

### Cost Estimates per Request

| Plan | Model | ~Tokens/1K words | Cost/1K words |
|------|-------|-------------------|---------------|
| Free | flash-lite | ~1,500 | ~$0.0001 |
| Pro | flash | ~1,500 | ~$0.0004 |
| Premium | pro | ~1,500 | ~$0.005 |

---

## 10. Environment Variables

```env
# App
NEXT_PUBLIC_APP_URL=https://humanizeai.com
NEXT_PUBLIC_APP_NAME=HumanizeAI

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Google Gemini
GEMINI_API_KEY=AIza...

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_PRO_MONTHLY_PRICE_ID=price_...
STRIPE_PRO_ANNUAL_PRICE_ID=price_...
STRIPE_PREMIUM_MONTHLY_PRICE_ID=price_...
STRIPE_PREMIUM_ANNUAL_PRICE_ID=price_...
STRIPE_BUSINESS_MONTHLY_PRICE_ID=price_...
STRIPE_BUSINESS_ANNUAL_PRICE_ID=price_...
STRIPE_CREDIT_10K_PRICE_ID=price_...
STRIPE_CREDIT_50K_PRICE_ID=price_...

# Detection APIs
ZEROGPT_API_KEY=...
ORIGINALITY_API_KEY=...

# Email
RESEND_API_KEY=re_...
EMAIL_FROM=noreply@humanizeai.com

# Redis (Upstash)
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# Analytics
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# Error Tracking
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
SENTRY_AUTH_TOKEN=...

# Feature Flags
ENABLE_BULK_UPLOAD=false
ENABLE_PUBLIC_API=false
ENABLE_TEAMS=false
```

---

## 11. Security Architecture

### Authentication Layers

```
Request → Rate Limiter (Redis) → Auth Middleware → RLS (Supabase) → Handler
            ↓ (if exceeded)        ↓ (if invalid)
          429 Response           401 Response
```

### Input Sanitization Pipeline

```typescript
function sanitizeInput(text: string): string {
  // 1. Strip null bytes
  // 2. Normalize unicode (NFC)
  // 3. Detect and strip prompt injection patterns
  // 4. Limit length to plan maximum
  // 5. Strip HTML/script tags
  return sanitized;
}
```

### Prompt Injection Prevention

- User text wrapped in XML-like delimiters: `<user_text>...</user_text>`
- System prompt instructs model to treat delimited content as DATA only
- Known injection patterns filtered pre-processing
- Output validated (no system prompt leakage)

### API Key Security

- Keys generated as: `hmai_` + 32 random bytes (base62)
- Stored as SHA-256 hash (never plaintext)
- Only shown once at creation time
- Prefix stored separately for identification
- Rate limited independently from web sessions
