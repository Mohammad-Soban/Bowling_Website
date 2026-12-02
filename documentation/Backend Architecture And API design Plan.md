# Backend Architecture & API Design Plan

## 1. Tech Stack Recommendation
* **Runtime & Framework:** Node.js with **NestJS** (TypeScript) — Modular architecture ideal for separating Scoring, Tournaments, Bookings, Anti-Cheating Verification, and Partner Portals.
* **Real-Time Engine:** Socket.io + Redis Pub/Sub Adapter — Sub-second score broadcasting to live match viewers, followers, and captain confirmation prompts.
* **Authentication:** JWT (Access + Refresh Tokens) with Mobile OTP Login (supports Web, Android, and iOS clients seamlessly).
* **Background Workers:** BullMQ (Redis) — Handles tournament round progressions, "King of the Alley" leaderboard recalculations, split-payment link expirations, and push notifications.

---

## 2. Core Micro-Modules & Business Logic

### A. Anti-Cheating & Score Verification Engine
* **GPS Venue Verification (`VenueVerificationService`):**
  * When a match is initialized, the backend calculates the **Haversine distance** between the creator's submitted `(lat, lng)` and the selected bowling alley's coordinates.
  * If `distance <= 150 meters`, the match is flagged `is_venue_verified = true` (**`Venue Verified`**). Otherwise, it is tagged `false` (**`Remote / Unverified Entry`**) and excluded from official global/venue leaderboards.
* **Dual-Captain / Opponent Confirmation (`MatchConfirmationService`):**
  * For competitive team matches and tournaments, when scoring ends, the match enters a `PENDING_CONFIRMATION` state.
  * The system dispatches a real-time Socket.io prompt (and SMS/WhatsApp OTP fallback) to the opposing team's captain or assigned Scorekeeper.
  * Stats and leaderboard updates are committed only after `confirmFinalScore()` is verified.

### B. Live Match, Dual-Mode Scoring & Story Generator
* **Squad & Shadow Profile Resolution:**
  * Supports loading players directly from a saved `Squad` or via individual mobile numbers (auto-creating shadow profiles for unregistered players).
* **Scoring Engine:**
  * *Mode A (10-Frame Detailed):* Validates bowling pin math and stores uploaded offline scoreboard photos in object storage.
  * *Mode B (Quick Summary):* Validates `0 <= total <= 300` and `0 <= strikes <= 12`.
* **Shareable Match Story Card Service:**
  * Uses `@vercel/og` (Satori) or `canvas` on the backend to dynamically render a crisp `1080x1920` (9:16) PNG summary card containing the player's avatar, score, strike count, alley name, and QR/watermark, returning a CDN URL for instant mobile sharing.

### C. Tournament State Machine
* **Formats:** Supports **Round Robin** and **Group Stages** (with dynamic conversion to Round Robin after $X$ rounds via `POST /tournaments/:id/convert-format`).
* **Scoring Modes:** Supports both cumulative point carry-over and per-round zero resets.
* **Organizer Overrides:**
  * `POST /tournaments/:id/adjust-points`: Applies bonus/penalty points with mandatory reason audit logs.
  * `POST /tournaments/:id/advance-round`: Advances top $N$ teams or finalizes the tournament.

### D. Booking, Split-Bill & Dynamic Pricing Engine
* **Lane Locking:** Uses Redis distributed locks (`SETNX` with 5-minute TTL) to prevent double-booking of specific lanes.
* **Dynamic Off-Peak Pricing & Add-Ons:**
  * Evaluates alley-configured time rules (e.g., Mon–Thu 12 PM – 4 PM off-peak discount) + adds selected **Shoe Rentals** and **F&B Combos** to the order total.
  * Applies **₹25 off per user** (up to 10 players) if the booking creator is a first-time user on a regular slot.
* **Group Split-Bill Engine:**
  * Generates unique payment sub-links (`/pay/split/:splitToken`) for up to 10 participants via Cashfree/Razorpay Payment Links. Tracks real-time payment status per friend and confirms the lane booking once shares are settled (or allows the organizer to cover remaining shares).

### E. Social Gamification & Alley Partner Portal
* **"King of the Alley" Cron/Event Aggregator:**
  * Whenever a **`Venue Verified`** match completes at an alley, compares the score against the venue's current Weekly and Monthly high scores, updating the venue crown holder and awarding a digital badge.
* **Alley Owner Self-Serve APIs:**
  * Endpoints for partner alleys to create manual walk-in lane blocks (`POST /partner/alleys/:id/block-lanes`), verify booking QR codes (`POST /partner/bookings/verify-qr`), manage off-peak offers, and view settlement statements.

---

## 3. Key REST & WebSocket Endpoints

| Module | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Matches** | `POST /api/v1/matches` | Create match + GPS Haversine check (`Venue Verified` vs `Unverified`) |
| **Matches** | `POST /api/v1/matches/:id/confirm` | Opponent Captain / Scorekeeper OTP or in-app final score approval |
| **Matches** | `GET /api/v1/matches/:id/story-card` | Generate 9:16 shareable Instagram/WhatsApp summary image |
| **Squads** | `POST /api/v1/squads` | Create permanent team roster with logo & member mobile numbers |
| **Bookings** | `POST /api/v1/bookings/lanes` | Book lanes (max 10 players), shoe rentals, F&B combos, & off-peak rates |
| **Bookings** | `POST /api/v1/bookings/:id/split-links` | Generate individual UPI split-payment links for group members |
| **Partner** | `POST /api/v1/partner/bookings/scan-qr` | Alley owner QR verification & manual lane blocking |
| **Leaderboards** | `GET /api/v1/alleys/:id/king-of-alley` | Fetch Weekly/Monthly top verified scorers for a specific venue |