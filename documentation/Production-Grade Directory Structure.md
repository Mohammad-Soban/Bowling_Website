# Production-Grade Monorepo Directory Structure (DRY & Maximum Reusability)

To achieve **zero code repetition (DRY)**, **strict end-to-end type safety**, and **seamless code sharing** across your **Next.js Web App**, **Android/iOS Capacitor Mobile Builds**, and **NestJS Backend**, the industry best practice is a **Turborepo + pnpm Monorepo**.

By extracting shared TypeScript interfaces, Zod validation schemas, bowling pin-math calculators, and GPS Haversine utilities into `/packages`, you write core business logic **once** and reuse it everywhere.

---

## 1. High-Level Monorepo Tree

```text
bowling-platform/
├── .github/                          # CI/CD Workflows (GitHub Actions)
│   └── workflows/
│       ├── ci-lint-test.yml          # Runs ESLint, TypeCheck, & Unit Tests on PRs
│       ├── deploy-frontend.yml       # Builds & deploys Next.js to Cloudflare Pages
│       ├── deploy-backend.yml        # Builds Docker image & deploys to Oracle Cloud + IBM Cloud
│       └── build-mobile.yml          # Compiles Android (.aab) & iOS (.ipa) via Capacitor
│
├── apps/                             # Deployable Applications
│   ├── web-mobile/                   # Unified Next.js App + Capacitor (Web, Android & iOS)
│   └── api/                          # NestJS Backend API, Socket.io & BullMQ Workers
│
├── packages/                         # Shared Internal Packages (Zero Repetition Layer)
│   ├── shared-types/                 # Single Source of Truth for DTOs, Enums & DB Models
│   ├── shared-validators/            # Zod Schemas shared by Frontend Forms & Backend Pipes
│   ├── bowling-engine/               # Pure TS Bowling Score Math, Handicap & GPS Haversine Utils
│   ├── ui-kit/                       # Reusable Atomic UI Components & Design Tokens
│   └── config-eslint-ts/             # Centralized ESLint, Prettier & TypeScript configs
│
├── docker/                           # Containerization & Multi-Cloud Infrastructure
│   ├── Dockerfile.api                # Multi-stage production Docker build for NestJS
│   ├── docker-compose.dev.yml        # Local PostgreSQL + Redis + MinIO setup
│   └── nginx/                        # Reverse proxy & WebSocket upgrade configs for OCI VMs
│
├── turbo.json                        # Turborepo build & caching pipeline config
├── pnpm-workspace.yaml               # Workspace dependency linking
└── package.json                      # Root scripts (dev, build, lint, test)
```

---

## 2. Detailed Breakdown of `/packages` (Maximum Reusability)

### A. `packages/bowling-engine/` *(Write Core Logic Once)*
Contains pure, framework-agnostic TypeScript functions used on both client (for instant UI feedback) and server (for tamper-proof validation):
```text
packages/bowling-engine/
├── src/
│   ├── scoring/
│   │   ├── frame-calculator.ts       # 10-frame strike/spare/open-frame pin math
│   │   ├── quick-score.validator.ts  # Validates Mode B (0-300 score, max 12 strikes)
│   │   └── mvp-calculator.ts         # Determines match winner & per-team MVP
│   ├── tournament/
│   │   ├── round-robin.engine.ts     # Generates Round Robin pairings & cumulative tables
│   │   ├── group-stage.engine.ts     # Handles group splits & Group-to-RR conversion
│   │   └── standings.sorter.ts       # Applies penalties/bonuses & tie-breaker rules
│   ├── geo/
│   │   └── haversine.ts              # GPS distance check (<= 150m -> "Venue Verified")
│   └── index.ts
└── package.json
```

### B. `packages/shared-types/` & `packages/shared-validators/`
Eliminates duplicate API interfaces and form validation logic:
```text
packages/shared-validators/
├── src/
│   ├── auth.schema.ts                # Indian 10-digit mobile number & OTP schemas
│   ├── match.schema.ts               # Match creation, player abbreviations & score payloads
│   ├── booking.schema.ts             # Lane booking (max 10 players), add-ons & split-bill
│   ├── tournament.schema.ts          # Tournament setup & penalty/bonus adjustment schemas
│   └── index.ts
└── package.json
```

---

## 3. Frontend + Mobile App (`apps/web-mobile/`)

Follows **Feature-Based Architecture** so every module (`scores`, `tournaments`, `book`, `network`, `partner`) is self-contained and easy to navigate:

```text
apps/web-mobile/
├── android/                          # Native Android Capacitor Project
├── ios/                              # Native iOS Capacitor Project
├── capacitor.config.ts               # Native plugins config (GPS, Camera, Share, AdMob)
├── public/
│   ├── models/                       # Optimized .glb/.gltf 3D bowler & alley assets
│   └── manifest.json                 # PWA configuration
│
└── src/
    ├── app/                          # Next.js App Router (Pages & Layouts only)
    │   ├── (public)/                 # Unauthenticated / SEO-indexed routes
    │   │   ├── page.tsx              # Home Page (3D Bowler Hero, Features, Alley Quote Form)
    │   │   └── layout.tsx
    │   ├── (platform)/               # Core App Shell (Top Header + Instagram Bottom Nav)
    │   │   ├── scores/
    │   │   │   ├── live/page.tsx
    │   │   │   └── tournaments/page.tsx
    │   │   ├── book/
    │   │   │   ├── alleys/page.tsx
    │   │   │   └── organizers/page.tsx
    │   │   ├── network/
    │   │   │   ├── community/page.tsx
    │   │   │   └── guides/[slug]/page.tsx
    │   │   └── profile/
    │   │       ├── stats/page.tsx
    │   │       ├── squads/page.tsx
    │   │       └── awards/page.tsx
    │   └── (partner)/                # Alley Owner Self-Serve Portal
    │       └── dashboard/page.tsx
    │
    ├── components/                   # Global Reusable Components
    │   ├── navigation/
    │   │   ├── DesktopTopNav.tsx     # Sticky top bar (>= 1024px)
    │   │   └── MobileBottomNav.tsx   # Instagram-style 5-tab bottom bar (< 1024px)
    │   ├── ads/
    │   │   ├── AdSlotWrapper.tsx     # Auto-hides Google/Meta ads if user.isPlusMember
    │   │   └── SponsoredPostCard.tsx # Native "Paid Advertisement" partnership card
    │   └── shared/                   # Modals, QR Scanner, Shareable 9:16 Story Generator
    │
    ├── features/                     # Isolated Domain Modules (Components + Hooks + API)
    │   ├── hero-3d/                  # Three.js / R3F spinning strike scene & GSAP timeline
    │   ├── live-scoring/             # Mode A/B scorecards, GPS badge, Dual-Captain OTP modal
    │   ├── tournaments/              # Standings tables, Round Robin/Group brackets
    │   ├── alley-booking/            # Lane picker, off-peak pricing, shoe add-ons, split-bill
    │   └── scorekeepers/             # Directory, booking modal & star rating widgets
    │
    ├── hooks/                        # Reusable Custom Hooks
    │   ├── useSocket.ts              # Auto-reconnecting Socket.io hook
    │   ├── useGeoLocation.ts         # Unified Web + Capacitor native GPS hook
    │   └── useNativeShare.ts         # One-tap Instagram/WhatsApp Story share sheet
    │
    └── lib/                          # Singleton Clients
        ├── api-client.ts             # Axios/Fetch wrapper with JWT auto-refresh
        └── query-client.ts           # TanStack Query setup
```

---

## 4. Backend API & Workers (`apps/api/`)

Follows **NestJS Modular Clean Architecture** where each business domain has its own Controller, Service, Repository, and WebSocket Gateway:

```text
apps/api/
├── prisma/                           # Database Schema & Migrations
│   ├── schema.prisma                 # Full PostgreSQL schema definition
│   ├── migrations/                   # Version-controlled SQL migrations
│   └── seed.ts                       # Seeds sample alleys, pricing rules & test users
│
└── src/
    ├── common/                       # Cross-Cutting Reusable Building Blocks
    │   ├── decorators/               # @CurrentUser(), @Roles('ALLEY_OWNER', 'ADMIN')
    │   ├── guards/                   # JwtAuthGuard, RolesGuard, PlusMemberGuard
    │   ├── interceptors/             # Standardized JSON response & logging interceptors
    │   ├── pipes/                    # ZodValidationPipe (consumes @repo/shared-validators)
    │   └── utils/                    # Redis distributed lock helper (5-min lane locking)
    │
    ├── config/                       # Typed Environment Variables (Cashfree, OCI, R2, MSG91)
    │
    ├── modules/                      # Domain-Driven Feature Modules
    │   ├── auth/                     # Mobile OTP login, JWT issuance & shadow account linking
    │   ├── users/                    # Profiles, follower graph, Squads/Clubs & Plus status
    │   ├── alleys/                   # Alley listings, Google Places sync, King of the Alley
    │   ├── bookings/                 # Lane locks, dynamic off-peak pricing, add-ons & split-bill
    │   ├── partner-portal/           # Alley owner QR ticket scanner, walk-in blocks & payouts
    │   ├── scorekeepers/             # Scorekeeper marketplace, event assignments & ratings
    │   ├── matches/                  # Live scoring, GPS verification, Captain OTP confirmation
    │   ├── tournaments/              # Round Robin/Group state machine, penalties & advancement
    │   ├── media/                    # Cloudflare R2 uploads & Satori 9:16 Story Card generator
    │   ├── payments/                 # Cashfree & Razorpay webhooks, UPI AutoPay & Easy Split
    │   └── community/                # Social feed posts, likes, guides & sponsored placements
    │
    ├── websockets/                   # Real-Time Socket.io Gateways
    │   ├── live-score.gateway.ts     # Broadcasts frame updates to match viewers & followers
    │   └── confirmation.gateway.ts   # Pushes real-time score confirmation prompts to captains
    │
    ├── workers/                      # BullMQ Background Job Processors
    │   ├── leaderboard.worker.ts     # Recalculates Weekly/Monthly "King of the Alley"
    │   └── split-expiry.worker.ts    # Expires unpaid group split-bill links cleanly
    │
    ├── app.module.ts                 # Root module wiring
    └── main.ts                       # Application bootstrap (CORS, Helmet, Compression)
```

---

## 5. Key Architectural Rules for Code Maintainability

1. **Zero Duplicate Business Logic:** Any math involving bowling frames, tournament standings, or GPS venue distance **must** live inside `packages/bowling-engine` so the frontend and backend never drift out of sync.
2. **Single-Source Validation:** Define every request/form schema once in `packages/shared-validators` using Zod—use it directly in React Hook Form on the frontend and `ZodValidationPipe` on NestJS controllers.
3. **Thin Controllers & Pages:** Keep Next.js `page.tsx` files and NestJS `*.controller.ts` files strictly focused on routing and request/response mapping; delegate all state and business logic to `features/*` (frontend) and `*.service.ts` (backend).
4. **Gateway Abstraction Pattern:** Wrap Cashfree and Razorpay behind a unified `PaymentProviderInterface` inside `modules/payments/` so switching or failing over between gateways requires zero changes to booking or subscription code.