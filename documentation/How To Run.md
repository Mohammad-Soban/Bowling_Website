# How to Run & Test Rollcall Bowling Platform

This guide explains how to run, verify, and test the **Rollcall** monorepo (Next.js frontend, NestJS + Socket.io backend, shared packages, and local SQLite3 database) on Windows or macOS/Linux.

---

## 1. Prerequisites & Directory Overview

- **Node.js:** `v20+` (verified on `v26.13.1`)
- **pnpm:** `v10+` (`10.12.1`)

> **Windows PowerShell Note:** If PowerShell blocks `pnpm` / `npm` scripts due to execution policy, use **`pnpm.cmd`** (or run from Command Prompt / Git Bash).

Key paths in this workspace:
- `apps/web-mobile` — Next.js App Router frontend + PWA (`http://localhost:3000`)
- `apps/api` — NestJS REST API + Socket.io gateways (`http://localhost:4000`)
- `packages/` — Shared `@repo/bowling-engine`, `@repo/shared-types`, `@repo/shared-validators`, `@repo/ui-kit`, `@repo/config-eslint-ts`
- `data/rollcall.sqlite` — Local SQLite3 database storing all temporary development data
- `documentation/` — Architecture, schema, deployment plans, and this guide

---

## 2. Initial Setup & SQLite3 Database

From the repository root (`Bowling-App`):

```powershell
# 1. Install all monorepo dependencies
pnpm.cmd install --child-concurrency=1

# 2. Push Prisma schema to data/rollcall.sqlite & generate Prisma Client
pnpm.cmd db:push

# 3. Seed realistic sample data (alleys, users, squads, matches, tournaments, bookings)
pnpm.cmd db:seed
```

To reset and re-seed the SQLite3 database at any time:

```powershell
pnpm.cmd db:reset
```

---

## 3. Running the Application Locally

Start both the **NestJS API (`:4000`)** and **Next.js Frontend (`:3000`)** in parallel:

```powershell
pnpm.cmd dev
```

Or run them in separate terminals:

```powershell
# Terminal 1: NestJS Backend + Socket.io
pnpm.cmd dev:api

# Terminal 2: Next.js Web/Mobile App
pnpm.cmd dev:web
```

Open **http://localhost:3000** in your browser.

---

## 4. End-to-End Feature Testing Walkthrough

### A. Mobile OTP Login & Persona Switcher
1. Click the **user avatar** in the top-right header (or bottom-left sidebar).
2. Test **Mobile OTP login** with any 10-digit Indian mobile number (e.g., `9845011111` or a brand-new number like `9845099999`) and dev OTP **`123456`**.
3. Or use **Quick Switch Seeded Personas** to test different roles:
   - **Arjun Kumar (`PLAYER` · Free)** — sees Google/Meta ad placeholders and standard pricing.
   - **Kiran Kulkarni (`PLAYER` · Plus)** — ad slots (`AdSlotWrapper`) automatically disappear.
   - **Vikram Rao (`ORGANIZER` · Plus)** — tournament organizer & verified scorekeeper.
   - **Meera Nair (`ALLEY_OWNER`)** — Strike Zone alley owner for the Partner Portal.

### B. Home Showcase (`/`)
- Click **Replay Shot** in the top-right 3D lane simulation card to replay the ball curve, pin scatter, and `STRIKE! X` overlay.
- Submit the **B2B Alley Partner Onboarding** form at the bottom to verify `POST /api/v1/alleys/partner-leads` persists leads to SQLite3.
- Click **Activate ₹100 / 3M** on the Rollcall Plus card (when signed in as a Free user) to upgrade and watch ad banners hide immediately.

### C. Live Scoring, GPS Verification & 9:16 Story Cards (`/scores/live`)
1. Click **Start New Match**.
2. Select **Strike Zone (Bengaluru)** and click **Check-in at Alley** (simulates standing within `150m` of the alley) — observe the green **`Venue Verified`** badge appear.
   - *(Try leaving GPS unset or using distant coordinates to see the **`Remote / Unverified`** badge instead.)*
3. Toggle **Play as Team Match**, pick **Bengaluru Strikers** from **Quick-Select Squad**, choose **Mode A: 10-Frame Scorecard** (or **Mode B: Quick Score**), and click **Initialize Match**.
4. Enter pin counts frame-by-frame (strikes `10`, spares, and 10th-frame fill balls) — totals and strike/spare counts calculate in real time via `@repo/bowling-engine`.
5. Optionally upload any image under **Upload Screen Photo**, then click **End & Request Captain Confirmation**.
6. Approve the score using OTP **`123456`** or **Confirm Final Score In-App** — lifetime stats and **King of the Alley** recalculate automatically.
7. Click **Share 9:16 Story** to preview and download the generated `1080×1920` SVG match card.

### D. Tournaments & Standings Engine (`/scores/tournaments`)
1. Open the seeded **Sunday Social Roll-Off** tournament.
2. Under **Organizer Controls**, record a Round 2 score, apply a bonus/penalty adjustment (e.g., `+10` with a mandatory reason), and hover over the **Bonus/Pen** badge in the standings table to inspect the audit reason.
3. Test **Switch to Round Reset / Cumulative** and **Convert to Round Robin**.
4. Advance to the next round or click **Finalize** to lock the tournament and grant the `TOURNAMENT_WIN` award.

### E. Lane Booking, Dynamic Pricing & UPI Split-Bill (`/book/alleys`)
1. Pick **Strike Zone** (`₹420/hr` base, `₹320/hr` Weekday Happy Hours Mon–Thu `12:00–16:00`).
2. Select a Monday–Thursday `14:00` slot to see **Weekday Happy Hours** apply automatically, or pick a weekend/evening slot as a new user to see **₹25 off per player** (up to 10 players).
3. Pick available lanes (greyed-out lanes reflect walk-in blocks), add **Pro Bowling Shoes** (with UK shoe size) and **F&B Combos**, and keep **Generate Group UPI Split-Payment Links** checked.
4. Submit to generate a QR ticket and individual `/pay/split/<token>` links. Open any **Pay Share** link to simulate Cashfree or Razorpay UPI payment and watch the booking transition from `PENDING` → `PARTIAL` → `PAID`.

### F. Alley Partner Self-Serve Portal (`/partner/dashboard`)
1. Enter seeded QR code **`RC-SZ-88412`** (or a newly booked QR ticket code) and click **Verify & Check In**.
2. Block lanes (e.g., `5, 6`) for walk-ins, then revisit `/book/alleys` for that date/time to confirm those lanes are blocked.
3. Add a new Off-Peak Happy Hour pricing rule and review the gross/net payout summary.

### G. Scorekeepers, Community & Profile
- **`/book/organizers`**: Hire a verified scorekeeper and submit a star rating & review.
- **`/network/community`**: Create posts, like entries, view native sponsored posts, and read tutorials under `/network/guides/[slug]`.
- **`/profile/stats`**, **`/profile/squads`**, **`/profile/awards`**: Filter match history (`ALL` / `VERIFIED` / `UNVERIFIED`), create permanent squads (auto-creating shadow accounts for unregistered phone numbers), and inspect trophies & **King of the Alley** crowns.

---

## 5. Automated Checks & Production Build

Run across all workspace packages from the root directory:

```powershell
# Unit tests (bowling pin math, GPS Haversine, Round Robin, booking pricing, MVP)
pnpm.cmd test

# TypeScript typecheck across all apps & packages
pnpm.cmd typecheck

# Full production build (Prisma generate, NestJS compile, Next.js production build)
pnpm.cmd build
```
