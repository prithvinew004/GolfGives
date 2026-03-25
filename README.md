# GolfGives — Golf Charity Subscription Platform

A full-stack subscription platform where golfers enter Stableford scores, compete in monthly prize draws, and support charities — built with Next.js 14, Supabase, Stripe, and shadcn/ui.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Features & PRD Compliance](#core-features--prd-compliance)
- [Draw Engine](#draw-engine)
- [Subscription System](#subscription-system)
- [Email Notifications](#email-notifications)
- [Database Schema](#database-schema)
- [API Routes](#api-routes)
- [Authentication](#authentication)
- [Admin Dashboard](#admin-dashboard)
- [Testing](#testing)
- [Design Decisions](#design-decisions)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js 14 (App Router)               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │  Pages    │  │Components│  │ API Routes│  │Middleware│ │
│  │ (13 pages)│  │(shadcn+  │  │ (8 routes)│  │(passthru)│ │
│  │          │  │Magic UI) │  │          │  │         │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────────┘ │
│       │              │              │                     │
│  ┌────┴──────────────┴──────────────┴───────────────────┐│
│  │              Hooks & Services Layer                   ││
│  │  useAuth · useScores · useSubscription · useProofs   ││
│  │  useDrawEngine · adminFetch/Patch/Create/Delete      ││
│  └──────────────────────┬───────────────────────────────┘│
└─────────────────────────┼────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
    ┌─────┴─────┐  ┌─────┴─────┐  ┌─────┴─────┐
    │  Supabase  │  │  Stripe   │  │  Email    │
    │  (Auth +   │  │ (Payments │  │ (Resend/  │
    │   DB +     │  │  + Webhooks│  │  SES)     │
    │  Storage)  │  │           │  │           │
    └───────────┘  └───────────┘  └───────────┘
```

**Key architectural decisions:**
- **Client-side auth** — Supabase uses localStorage tokens; middleware passes through all requests. Auth state managed via `onAuthStateChange` in the `useAuth` hook.
- **Service layer pattern** — API routes handle server-side logic with service-role Supabase client. Client components call API routes via service functions in `src/lib/services/`.
- **Lazy Stripe initialization** — Stripe SDK is lazy-loaded to prevent build-time crashes when API keys aren't set.
- **Type-safe database** — Full TypeScript types in `src/types/database.ts` matching the Supabase schema.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | Supabase (PostgreSQL + Auth + Storage) |
| Payments | Stripe (Checkout + Webhooks) |
| UI Components | shadcn/ui + Radix UI primitives |
| Animations | Magic UI, React Bits, Framer Motion, GSAP |
| Styling | Tailwind CSS + tailwindcss-animate |
| Email | Resend API (pluggable to SendGrid/SES) |
| Testing | Jest + ts-jest |
| Deployment | Vercel (with Cron Jobs) |

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/           # Login, Register, OAuth Callback
│   ├── (dashboard)/      # All authenticated pages
│   │   ├── admin/        # Admin dashboard (role-gated)
│   │   ├── charities/    # Charity directory + [id] profile
│   │   ├── dashboard/    # User dashboard (6 tabs)
│   │   ├── donate/       # Direct donation page
│   │   ├── events/       # Charity golf events
│   │   ├── leaderboard/  # Public winner leaderboard
│   │   ├── results/      # Public draw results
│   │   └── subscriptions/# Plan selection + Stripe checkout
│   ├── api/
│   │   ├── admin/        # Admin CRUD (GET/POST/PATCH/DELETE)
│   │   ├── draws/
│   │   │   ├── execute/  # Run monthly draw (admin)
│   │   │   └── schedule/ # Cron endpoint for auto-scheduling
│   │   ├── notifications/# Email notification trigger
│   │   ├── proofs/       # Score proof upload + review
│   │   ├── scores/       # Score CRUD (1-45, max 5)
│   │   ├── stripe/       # Checkout session creation
│   │   └── webhooks/     # Stripe webhook handler
│   ├── globals.css       # Golf-themed CSS variables
│   ├── layout.tsx        # Root layout (Navbar + Footer)
│   └── page.tsx          # Landing page
├── components/
│   ├── admin/            # 6 admin panel components
│   ├── dashboard/        # 7 user dashboard components
│   ├── layout/           # Navbar + Footer
│   ├── magic-ui/         # 9 animation components
│   ├── react-bits/       # 6 interaction components
│   ├── shared/           # Reusable (PlanCard, EventCard, etc.)
│   └── ui/               # 22 shadcn/ui primitives
├── config/site.ts        # Plans, nav links, site metadata
├── hooks/                # 6 custom React hooks
├── lib/
│   ├── draw-engine.ts    # Core draw algorithm
│   ├── email/            # Email notification service
│   ├── services/         # Client-side API service functions
│   ├── supabase/         # Supabase client + server helpers
│   └── utils.ts          # cn() utility
├── types/database.ts     # Full Supabase type definitions
└── middleware.ts          # Pass-through middleware
```

---

## Core Features & PRD Compliance

| PRD Requirement | Status | Implementation |
|----------------|--------|---------------|
| User registration with charity selection | ✅ | `/register` with charity dropdown |
| Google OAuth | ✅ | Supabase OAuth with `/callback` |
| 3-tier subscription (Birdie/Eagle/Albatross) | ✅ | Monthly + yearly pricing, Stripe checkout |
| Subscription access control | ✅ | `SubscriptionGate` component + `useSubscription` hook |
| Subscription cancellation | ✅ | Cancel button in dashboard + email notification |
| Score entry (Stableford 1-45) | ✅ | Validated input, API route with range check |
| Latest 5 scores only | ✅ | API pruning + DB trigger (`prune_old_scores`) |
| Score editing | ✅ | Edit dialog in score history |
| Score proof upload | ✅ | Drag-and-drop, Supabase Storage, admin review |
| Monthly prize draw (5 numbers, 1-45) | ✅ | `draw-engine.ts` with random + algorithmic modes |
| Prize tiers (5/4/3 match → 40/35/25%) | ✅ | `REWARD_TIERS` constant, tested |
| Jackpot rollover | ✅ | Carry-over parameter in `executeDraw()` |
| Charity donation (min 10%) | ✅ | Slider in dashboard, enforced in draw engine |
| Direct donations | ✅ | `/donate` page with real Supabase data |
| Charity directory + profiles | ✅ | `/charities` + `/charities/[id]` |
| Events with registration | ✅ | `/events` with Supabase event_registrations |
| Admin dashboard (6 tabs) | ✅ | Analytics, Users, Charities, Draws, Winners, Proofs |
| Admin user management | ✅ | Role editing + subscription plan/status editing |
| Admin draw execution | ✅ | Execute + simulate with mode selection |
| Admin winner verification + payout | ✅ | Mark as paid with email notification |
| Admin charity CRUD | ✅ | Create, edit, toggle active, delete |
| Admin proof review | ✅ | Approve/reject with notes |
| Public leaderboard | ✅ | `/leaderboard` with draw_leaderboard view |
| Public draw results | ✅ | `/results` showing winning numbers + stats |
| Automated draw scheduling | ✅ | `/api/draws/schedule` cron + Vercel Cron config |
| Email notifications (6 templates) | ✅ | Welcome, subscription, draw, winner, payout |
| RLS policies | ✅ | 4 SQL migration files with comprehensive policies |
| Responsive design | ✅ | Mobile-first with Tailwind breakpoints |
| Error boundary | ✅ | Global `ErrorBoundary` component |

---

## Draw Engine

The draw engine (`src/lib/draw-engine.ts`) is the core algorithm:

1. **Number Generation** — 5 unique random integers (1-45), sorted ascending
2. **Matching** — Each user's 5 scores compared against winning numbers
3. **Tier Classification** — 5-match (Jackpot), 4-match (Major), 3-match (Minor)
4. **Prize Distribution** — Pool split 40/35/25% across tiers, equal split within tier
5. **Charity Deduction** — User's donation percentage deducted from prize
6. **Jackpot Rollover** — Unclaimed 5-match pool carries to next draw

**Two modes:**
- `random` — Pure lottery-style random number generation
- `algorithmic` — Score-weighted generation (more frequent scores have higher probability)

**Automated scheduling** via `/api/draws/schedule`:
- Opens upcoming draws when draw_date arrives
- Closes draws 24 hours after draw_date
- Auto-creates next month's draw if none exists
- Triggered by Vercel Cron (`0 0 1 * *` — 1st of each month)

---

## Subscription System

```
User → /subscriptions → Select Plan → /api/stripe → Stripe Checkout
                                                   ↓
                                          Stripe Webhook → /api/webhooks
                                                   ↓
                                          Supabase subscriptions table
                                                   ↓
                                          useSubscription hook → SubscriptionGate
```

- **3 tiers**: Birdie ($29/mo), Eagle ($79/mo), Albatross ($149/mo)
- **Yearly pricing**: ~17% discount
- **Dev mode fallback**: When Stripe keys aren't configured, subscriptions are created directly in the database
- **Access control**: `SubscriptionGate` wraps Scores and Draws tabs — non-subscribers see a paywall

---

## Email Notifications

6 email templates in `src/lib/email/notifications.ts`:

| Template | Trigger | Content |
|----------|---------|---------|
| `welcome` | User registration | Welcome message + getting started |
| `subscription_created` | Stripe checkout / dev fallback | Plan confirmation |
| `subscription_cancelled` | User cancels subscription | Cancellation + period end date |
| `draw_result` | Draw execution | Winning numbers |
| `winner_notification` | Draw execution (per winner) | Match count + prize amount |
| `payout_completed` | Admin marks winner as paid | Payout + charity donation amounts |

**Provider**: Resend API in production, console logging in development.

---

## Database Schema

5 SQL migration files, run in order:

1. `supabase-schema.sql` — Base tables (profiles, charities, events, subscriptions, donations)
2. `supabase-migration-scores-draws.sql` — Scores (1-45, auto-prune), draws, winners, views
3. `supabase-migration-draw-results.sql` — Draw results, winner match columns, `increment_charity_total` RPC
4. `supabase-migration-score-proofs.sql` — Score proofs + Supabase Storage bucket
5. `supabase-migration-rls-policies.sql` — Additional RLS policies for all operations

**12 tables**: profiles, scores, charities, draws, draw_entries, winners, draw_results, subscriptions, events, donations, event_registrations, score_proofs

**2 views**: user_score_summary, draw_leaderboard

**Key RLS patterns:**
- Users can read/write their own data
- Admins can manage all data (via `role = 'admin'` check)
- Public read access for charities, events, draws, winners, draw_results

---

## API Routes

| Route | Methods | Auth | Purpose |
|-------|---------|------|---------|
| `/api/scores` | GET, POST | User | Score CRUD with 1-45 validation |
| `/api/proofs` | GET, POST, PATCH | User/Admin | Proof upload + admin review |
| `/api/stripe` | POST | User | Create Stripe checkout session |
| `/api/webhooks` | POST | Stripe | Handle Stripe webhook events |
| `/api/draws/execute` | POST | Admin | Execute monthly draw |
| `/api/draws/schedule` | GET | Cron | Auto-schedule draws |
| `/api/admin` | GET, POST, PATCH, DELETE | Admin | Full admin CRUD |
| `/api/notifications` | POST | User | Trigger email notifications |

---

## Authentication

- **Provider**: Supabase Auth (email/password + Google OAuth)
- **Strategy**: Client-side with `onAuthStateChange` listener
- **Middleware**: Pass-through (no server-side auth checks — all auth is client-side)
- **Profile creation**: Automatic via PostgreSQL trigger on `auth.users` insert
- **Redirect URI**: `https://fhwnqlxthfwhdfbewvqq.supabase.co/auth/v1/callback`

---

## Admin Dashboard

Role-gated at `/admin` — checks `profiles.role = 'admin'`.

**6 tabs:**
1. **Analytics** — Total users, active subscriptions, revenue estimate, charity impact, prize pool stats
2. **Users** — Search, role editing, subscription plan/status management
3. **Charities** — Full CRUD with active toggle
4. **Draws** — Execute draws (random/algorithmic), simulate, view results
5. **Winners** — Verify winners, mark as paid (triggers payout email)
6. **Proofs** — Review uploaded score proofs, approve/reject with notes

---

## Testing

**43 tests** across 2 test suites:

```bash
npm test
```

**Test coverage:**
- Draw engine: number generation, matching, tier classification, prize distribution
- Jackpot rollover: single draw, multi-draw accumulation, carry-over
- Score system: range validation, pruning, sorting
- Charity contributions: minimum 10%, calculation accuracy, 100% donation
- Prize pool: tier distribution, equal splitting
- Subscription access control: active/expired/cancelled states
- Email templates: required fields validation
- Draw scheduling: date calculation, cutoff logic
- Leaderboard: sorting, aggregation

---

## Design Decisions

### Why client-side auth?
Supabase JS uses localStorage for token storage. Server-side middleware can't access these tokens reliably in Next.js App Router. `onAuthStateChange` provides the most reliable auth state.

### Why lazy Stripe initialization?
Stripe SDK throws at import time if no API key is set. Lazy initialization via `getStripe()` prevents build failures in environments without Stripe keys configured.

### Why `(sb.from("table") as any)` casts?
Supabase's typed client sometimes infers `never` for update operations when the TypeScript types don't perfectly match the runtime schema. The `as any` cast is a pragmatic workaround that maintains runtime correctness.

### Why separate service-role and anon clients?
- **Anon client** (with user's JWT): Used for user-scoped operations respecting RLS
- **Service-role client**: Used in API routes for cross-user operations (draw execution, admin management) that bypass RLS

### Why no server components for data fetching?
The app relies heavily on Supabase client-side auth. Server components can't access the user's auth token from localStorage, so all data fetching happens client-side via hooks.

### Why Vercel Cron for draw scheduling?
Vercel Cron provides zero-infrastructure scheduled execution. The `/api/draws/schedule` endpoint is idempotent — safe to call multiple times without side effects.

---

## Getting Started

```bash
# Install dependencies
npm install

# Set up environment variables (see below)
cp .env.example .env.local

# Run database migrations in Supabase SQL Editor (in order):
# 1. supabase-schema.sql
# 2. supabase-migration-scores-draws.sql
# 3. supabase-migration-draw-results.sql
# 4. supabase-migration-score-proofs.sql
# 5. supabase-migration-rls-policies.sql

# Start development server
npm run dev

# Run tests
npm test

# Production build
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

---

## Environment Variables

```env
# Supabase (required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe (optional — falls back to dev mode)
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_BIRDIE_MONTHLY=price_...
STRIPE_PRICE_BIRDIE_YEARLY=price_...
STRIPE_PRICE_EAGLE_MONTHLY=price_...
STRIPE_PRICE_EAGLE_YEARLY=price_...
STRIPE_PRICE_ALBATROSS_MONTHLY=price_...
STRIPE_PRICE_ALBATROSS_YEARLY=price_...

# Email (optional — falls back to console logging)
EMAIL_API_KEY=re_...
EMAIL_FROM=noreply@golfgives.com

# Cron (optional — secures the schedule endpoint)
CRON_SECRET=your-cron-secret
```

---

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import in Vercel
3. Set environment variables
4. Deploy — Vercel Cron auto-configures from `vercel.json`

### Manual

```bash
npm run build
npm start
```

Set up an external cron job to call `GET /api/draws/schedule` monthly with the `Authorization: Bearer <CRON_SECRET>` header.

---

## License

Private project — Digital Heroes PRD implementation.
