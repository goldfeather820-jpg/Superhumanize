# Technical Standards — HumanizeAI

## Tech Stack Rationale

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | Next.js 14 (App Router) | Full-stack in one repo, edge-ready, streaming support |
| Language | TypeScript (strict) | Type safety, better DX, fewer runtime errors |
| Styling | Tailwind CSS + shadcn/ui | Rapid UI development, consistent design system |
| Database | Supabase (Postgres) | Managed Postgres with RLS, real-time, auth built-in |
| Auth | Supabase Auth | Email + OAuth, JWT tokens, RLS integration |
| AI | Google Gemini API | Best cost/quality ratio, large context windows |
| Payments | Stripe | Industry standard, billing portal, webhooks |
| Email | Resend | Developer-friendly, React email templates |
| Rate Limiting | Upstash Redis | Serverless Redis, edge-compatible |
| Analytics | PostHog | Privacy-first, event tracking, feature flags |
| Error Tracking | Sentry | Real-time error monitoring, source maps |
| File Parsing | mammoth + pdf-parse | Lightweight, server-side doc parsing |
| Deployment | Vercel | Zero-config Next.js deployment, edge functions |

## Coding Conventions

### TypeScript

- **Strict mode** enabled (`strict: true` in tsconfig)
- **No `any` types** — use `unknown` and narrow with type guards
- **Prefer interfaces** over type aliases for object shapes
- **Use `const` assertions** for literal types
- **Explicit return types** on all exported functions
- **Zod schemas** for all runtime validation (API inputs, env vars)

### Naming Conventions

| Entity | Convention | Example |
|--------|-----------|---------|
| Files (components) | kebab-case | `humanizer-input.tsx` |
| Files (utilities) | kebab-case | `credit-manager.ts` |
| Files (types) | kebab-case | `subscription.types.ts` |
| React components | PascalCase | `HumanizerInput` |
| Functions | camelCase | `calculateCredits()` |
| Constants | UPPER_SNAKE_CASE | `MAX_WORD_COUNT` |
| Environment vars | UPPER_SNAKE_CASE | `GEMINI_API_KEY` |
| Database tables | snake_case | `usage_logs` |
| Database columns | snake_case | `created_at` |
| API routes | kebab-case paths | `/api/humanize/run` |
| CSS classes | Tailwind utilities | No custom CSS unless necessary |

### File Organization Rules

- **One component per file** (except tightly coupled sub-components)
- **Co-locate** tests, types, and utilities with their feature
- **Barrel exports** (`index.ts`) only at feature boundaries
- **No circular imports** — enforce with ESLint
- **Max file length**: 300 lines (split if longer)

### Code Style

```typescript
// Prefer early returns
function processText(input: string): Result {
  if (!input.trim()) {
    return { error: "Empty input" };
  }
  // ... main logic
}

// Use descriptive variable names
const wordCount = text.split(/\s+/).length; // NOT: const wc = ...

// Prefer named exports
export function calculateCredits(/* ... */) {}

// Use const for functions that won't be reassigned
const formatResponse = (data: HumanizeResult): APIResponse => {
  // ...
};
```

### Error Handling

- **Custom error classes** extending a base `AppError`
- **Never throw in API routes** — return structured error responses
- **Log errors with context** (user ID, request ID, operation)
- **User-facing errors** must be friendly and actionable
- **Use Result pattern** for operations that can fail:

```typescript
type Result<T, E = AppError> = 
  | { success: true; data: T }
  | { success: false; error: E };
```

### API Design

- **RESTful** endpoints with consistent response envelope
- **Zod validation** on all request bodies
- **Rate limiting** on all public endpoints
- **Auth middleware** with Supabase JWT verification
- **Consistent error codes** mapped to HTTP status codes
- **Streaming responses** for humanization endpoint

### Response Envelope

```typescript
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": { "code": "CREDITS_EXCEEDED", "message": "..." } }
```

### Git Conventions

- **Branch naming**: `feat/`, `fix/`, `chore/`, `docs/` prefixes
- **Commit messages**: Conventional Commits format
  - `feat: add humanization streaming`
  - `fix: correct credit deduction on retry`
  - `chore: update dependencies`
- **PR titles**: Match commit convention
- **No force pushes** to main

### Environment Variables

- All secrets in `.env.local` (never committed)
- Validated at startup with Zod schema
- Prefixed: `NEXT_PUBLIC_` only for client-safe values
- Document all env vars in `.env.example`

### Performance Standards

- **API response time**: < 200ms for non-AI endpoints
- **Humanization start**: < 500ms to first token (streaming)
- **Page load**: < 2s LCP on 3G connection
- **Bundle size**: < 200KB initial JS (code-split aggressively)
- **Database queries**: < 50ms (index all filtered columns)

### Security Practices

- **Never trust client input** — validate everything server-side
- **Parameterized queries** only (Supabase handles this)
- **Rate limit** by user ID AND IP address
- **Sanitize** all text before passing to AI models
- **CORS** restricted to known origins
- **CSP headers** configured in next.config
- **No sensitive data in URLs** or query params
