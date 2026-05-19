# Folder Structure — HumanizeAI

## Project Root

```
humanize-ai/
├── .kiro/
│   └── steering/          # Kiro steering files
├── src/
│   ├── app/               # Next.js App Router pages & API routes
│   ├── components/        # Shared React components
│   ├── features/          # Feature-based modules
│   ├── lib/               # Core utilities and shared logic
│   ├── hooks/             # Custom React hooks
│   ├── types/             # Shared TypeScript types
│   └── styles/            # Global styles (minimal — use Tailwind)
├── supabase/
│   ├── migrations/        # SQL migration files
│   └── seed.sql           # Development seed data
├── public/                # Static assets
├── tests/                 # Integration & E2E tests
├── scripts/               # Build & deployment scripts
└── docs/                  # Project documentation
```

## Detailed Structure

### `src/app/` — Next.js App Router

```
src/app/
├── (auth)/                    # Auth route group (no layout chrome)
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   ├── forgot-password/page.tsx
│   └── callback/route.ts      # OAuth callback
├── (dashboard)/               # Authenticated route group
│   ├── layout.tsx             # Dashboard shell (sidebar, nav)
│   ├── page.tsx               # Main humanizer workspace
│   ├── history/page.tsx       # Humanization history
│   ├── presets/page.tsx       # Saved presets
│   ├── settings/
│   │   ├── page.tsx           # Account settings
│   │   ├── billing/page.tsx   # Subscription & credits
│   │   └── api-keys/page.tsx  # API key management
│   └── team/                  # Business tier only
│       ├── page.tsx           # Team dashboard
│       └── members/page.tsx   # Team member management
├── (marketing)/               # Public marketing pages
│   ├── page.tsx               # Landing page
│   ├── pricing/page.tsx
│   ├── about/page.tsx
│   └── blog/                  # SEO blog
├── api/                       # API routes
│   ├── humanize/
│   │   ├── run/route.ts       # POST - Main humanization endpoint
│   │   ├── stream/route.ts    # POST - Streaming humanization
│   │   └── bulk/route.ts      # POST - Bulk file humanization
│   ├── detect/
│   │   └── route.ts           # POST - AI detection scoring
│   ├── credits/
│   │   ├── route.ts           # GET - Credit balance
│   │   └── usage/route.ts     # GET - Usage history
│   ├── history/
│   │   ├── route.ts           # GET - List humanizations
│   │   └── [id]/route.ts      # GET/DELETE - Single humanization
│   ├── presets/
│   │   ├── route.ts           # GET/POST - List/create presets
│   │   └── [id]/route.ts      # PUT/DELETE - Update/delete preset
│   ├── stripe/
│   │   ├── checkout/route.ts  # POST - Create checkout session
│   │   ├── portal/route.ts    # POST - Billing portal link
│   │   └── webhook/route.ts   # POST - Stripe webhooks
│   ├── auth/
│   │   └── callback/route.ts  # GET - OAuth callback handler
│   ├── user/
│   │   ├── route.ts           # GET/PUT - User profile
│   │   └── export/route.ts    # GET - GDPR data export
│   └── v1/                    # Public API (Premium+)
│       ├── humanize/route.ts
│       └── detect/route.ts
├── layout.tsx                 # Root layout
├── not-found.tsx              # 404 page
└── error.tsx                  # Global error boundary
```

### `src/components/` — Shared Components

```
src/components/
├── ui/                        # shadcn/ui primitives (auto-generated)
│   ├── button.tsx
│   ├── input.tsx
│   ├── dialog.tsx
│   └── ...
├── layout/                    # Layout components
│   ├── sidebar.tsx
│   ├── header.tsx
│   ├── footer.tsx
│   └── mobile-nav.tsx
├── forms/                     # Reusable form components
│   ├── text-editor.tsx        # Main text input/output editor
│   ├── mode-selector.tsx
│   ├── intensity-slider.tsx
│   └── word-counter.tsx
├── feedback/                  # User feedback components
│   ├── ai-score-gauge.tsx     # Detection score visualization
│   ├── diff-viewer.tsx        # Original vs humanized diff
│   ├── toast-provider.tsx
│   └── loading-skeleton.tsx
└── billing/                   # Billing-related components
    ├── credit-display.tsx
    ├── usage-chart.tsx
    └── plan-card.tsx
```

### `src/features/` — Feature Modules

```
src/features/
├── humanizer/                 # Core humanization feature
│   ├── humanizer-service.ts   # Orchestrates humanization pipeline
│   ├── humanizer-pipeline.ts  # Multi-pass logic
│   ├── prompt-builder.ts      # Dynamic prompt construction
│   ├── text-processor.ts      # Input preprocessing
│   ├── format-preserver.ts    # Preserves formatting through rewrites
│   └── humanizer.types.ts     # Feature-specific types
├── detector/                  # AI detection feature
│   ├── detector-service.ts    # Detection orchestration
│   ├── providers/
│   │   ├── zerogpt.ts         # ZeroGPT API client
│   │   ├── originality.ts     # Originality.ai API client
│   │   └── internal.ts        # Custom classifier
│   └── detector.types.ts
├── credits/                   # Credit management
│   ├── credit-service.ts      # Credit operations
│   ├── credit-guard.ts        # Middleware for credit checks
│   └── credits.types.ts
├── stripe/                    # Payment processing
│   ├── stripe-service.ts      # Stripe operations
│   ├── webhook-handler.ts     # Webhook event processing
│   └── stripe.types.ts
├── auth/                      # Authentication
│   ├── auth-service.ts        # Auth operations
│   ├── auth-middleware.ts     # Route protection
│   └── auth.types.ts
└── email/                     # Email notifications
    ├── email-service.ts       # Send emails via Resend
    └── templates/             # React Email templates
        ├── welcome.tsx
        ├── credit-warning.tsx
        └── payment-failed.tsx
```

### `src/lib/` — Core Utilities

```
src/lib/
├── prompts/                   # Humanization prompt templates
│   ├── base-system.ts         # Base system prompt
│   ├── modes/                 # Mode-specific prompts
│   │   ├── academic.ts
│   │   ├── casual.ts
│   │   ├── creative.ts
│   │   ├── essay.ts
│   │   ├── formal.ts
│   │   ├── marketing.ts
│   │   ├── standard.ts
│   │   └── technical.ts
│   ├── intensities/           # Intensity modifiers
│   │   ├── light.ts
│   │   ├── medium.ts
│   │   └── aggressive.ts
│   └── passes/                # Pass-specific prompts
│       ├── pass-1-structural.ts
│       ├── pass-2-stylistic.ts
│       └── pass-3-evasion.ts
├── gemini/                    # Gemini API client
│   ├── client.ts             # Configured client instance
│   ├── models.ts             # Model selection logic
│   └── cache.ts              # Context caching implementation
├── supabase/                  # Supabase clients
│   ├── server.ts             # Server-side client
│   ├── client.ts             # Client-side client
│   ├── admin.ts              # Service role client (webhooks)
│   └── middleware.ts          # Auth middleware helper
├── redis/                     # Upstash Redis
│   ├── client.ts             # Redis client
│   └── rate-limiter.ts       # Rate limiting logic
├── validators/                # Zod schemas
│   ├── humanize.ts           # Humanization request validation
│   ├── auth.ts               # Auth-related validation
│   └── common.ts             # Shared validators
├── errors/                    # Error handling
│   ├── app-error.ts          # Base error class
│   ├── error-codes.ts        # Error code registry
│   └── error-handler.ts      # Global error handler
├── constants.ts               # App-wide constants
├── config.ts                  # Validated environment config
└── utils.ts                   # Small utility functions
```

### `src/hooks/` — Custom React Hooks

```
src/hooks/
├── use-humanize.ts            # Humanization with streaming
├── use-credits.ts             # Credit balance & usage
├── use-auth.ts                # Auth state management
├── use-keyboard-shortcuts.ts  # Global keyboard shortcuts
├── use-word-count.ts          # Real-time word counting
└── use-theme.ts               # Dark/light mode toggle
```

### `src/types/` — Shared Types

```
src/types/
├── database.types.ts          # Auto-generated Supabase types
├── api.types.ts               # API request/response types
├── subscription.types.ts      # Plan & subscription types
└── humanize.types.ts          # Humanization-specific types
```

## File Naming Rules

1. **All files**: `kebab-case.ts` or `kebab-case.tsx`
2. **Type files**: `*.types.ts` suffix
3. **Test files**: `*.test.ts` or `*.test.tsx` (co-located)
4. **Config files**: Root level, standard names (`next.config.ts`, `tailwind.config.ts`)
5. **Migration files**: `YYYYMMDDHHMMSS_description.sql`
6. **No index files** except at feature boundaries for barrel exports

## Import Order (enforced by ESLint)

```typescript
// 1. React/Next.js imports
import { useState } from "react";
import { NextRequest } from "next/server";

// 2. Third-party libraries
import { z } from "zod";
import Stripe from "stripe";

// 3. Internal absolute imports (@/ alias)
import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/errors/app-error";

// 4. Relative imports (feature-local)
import { HumanizerPipeline } from "./humanizer-pipeline";
import type { HumanizeRequest } from "./humanizer.types";
```

## Rules

- **Feature isolation**: Features should not import from other features directly. Use `lib/` for shared logic.
- **No business logic in components**: Components call hooks/services; logic lives in `features/` or `lib/`.
- **API routes are thin**: They validate input, call services, and format responses. No business logic inline.
- **Prompts are data, not code**: Prompt templates should be easily editable without touching business logic.
- **Database access only through services**: No direct Supabase calls in components or API routes.
