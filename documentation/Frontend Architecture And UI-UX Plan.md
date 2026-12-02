# Frontend Architecture & UI/UX Plan

## 1. Tech Stack & Cross-Platform Strategy (Web + Android + iOS)
* **Web Framework:** Next.js (React) with TypeScript — Provides SEO-friendly SSR for alley listings, public tournaments, and community posts.
* **Mobile App Strategy (Android & iOS):** **Capacitor.js** (or Expo/React Native sharing business logic) wrapping the responsive Next.js PWA. Capacitor allows you to maintain **one single codebase** while compiling native `.apk`/`.aab` (Android) and `.ipa` (iOS) binaries with direct access to native GPS, Push Notifications, Camera (for scoreboard scanning), and Native Share Sheets (for Instagram/WhatsApp Stories).
* **Styling:** Tailwind CSS + Shadcn UI — Mobile-first, tablet-adaptive responsive layout (`sm:`, `md:`, `lg:` breakpoints).
* **3D Animation:** Three.js / React Three Fiber (`@react-three/fiber` & `@react-three/drei`) + GSAP — For the interactive 3D bowler spinning shot animation and UI overlay transition.
* **State Management & Real-Time:** TanStack Query (React Query) + Socket.io-client.

---

## 2. Instagram-Style Adaptive Navigation (Mobile, Tablet & Desktop)
To deliver a native app feel across mobile web, tablets, and iOS/Android builds:
* **Desktop & Large Tablets (`>= 1024px`):**
  * Sleek sticky **Top Navigation Bar** featuring the brand logo on the left, main navigation links in the center, and quick-action/profile icons on the right.
* **Mobile & Portrait Tablets (`< 1024px`):**
  * **Minimal Top Header:** Displays Brand Logo, City/Alley Selector, and Direct Notifications/Messages icon.
  * **Fixed Instagram-Style Bottom Navigation Bar (5 Core Tabs):**
    1. **Home** (Icon + Label)
    2. **Scores** (Opens bottom sheet/sub-tabs for *Live Scores* & *Live Tournaments*)
    3. **Book** (Center highlighted action button for *Alley Booking* & *Scorekeeper Booking*)
    4. **Network** (Opens *Community Feed* & *How-To Video/Text Guides*)
    5. **Profile** (User Avatar -> *Player Stats*, *Squads/Clubs*, & *Awards*)

---

## 3. Page-by-Page Breakdown

### A. Home Page (`/`)
1. **Hero Section (3D Animation):**
   * Full-viewport canvas rendered via React Three Fiber.
   * Timeline orchestrated with GSAP: Bowler approaches -> releases a high-rev spinning shot -> ball curves into the pocket -> pins scatter -> camera zooms back as a glassmorphic scoreboard card pops up indicating **"STRIKE! X"** with CTAs (*"Book a Lane"*, *"Start Live Match"*).
   * *Mobile optimization:* Adaptive DPR (Device Pixel Ratio) scaling and WebM video fallback on low-RAM mobile devices.
2. **Core Features & Alley Exploration Showcase:**
   * Touch-friendly horizontal swipe carousels on mobile/tablet and Bento-grid on desktop showcasing Live Scoring, Tournaments, Verified Scorekeepers, and Partnered Alleys.
3. **Sponsored Partnership Feed & Ad Placements:**
   * **Native Partnership Post:** Styled like a social post marked `"Sponsored / Paid Advertisement"` promoting your own organizer services.
   * **Google AdSense / AdMob & Meta Audience Network Banners:** Clean, non-intrusive ad slots placed between feed sections (automatically hidden for **Plus Members**).
4. **Plus Membership Promo Card:**
   * Highlights **₹100 / 3 months** (Introductory Offer) then **₹200 / 3 months** for an ad-free experience and deep frame-by-frame profile analytics.
5. **B2B Alley Partner Onboarding Form:**
   * Lead-generation form (*Alley Name, City, Lane Count, Contact Details*) for alleys to request a quote and join the booking network.

### B. Scores Module
1. **Live Scores (`/scores/live`):**
   * **Active Matches Feed:** Displays ongoing matches with a **`Venue Verified`** green shield badge (when GPS matches the alley) or **`Remote / Unverified Entry`** tag.
   * **Start New Match Wizard:**
     * Auto-fetches Alley Name & Location via GPS.
     * Toggle *"Play as Team"* (supports 2+ teams) + **Quick-Select Squad/Club** dropdown so players don't have to re-type teammates' mobile numbers.
     * Manual Player Entry: Mobile number, Full Name, 3-letter Screen Abbreviation.
   * **Dual Scoring Interfaces:**
     * *Mode A (Frame-by-Frame / 10 Attempts):* Interactive bowling scorecard grid (Frames 1–10) + **"Upload Offline Screen Photo"** button.
     * *Mode B (Quick Tournament Entry):* Total Score input + Strike Count counter.
   * **Dual-Captain / Opponent Confirmation Modal:**
     * At match end, triggers an OTP or in-app prompt to the opposing team captain or assigned Scorekeeper to tap **"Confirm Final Score"** before locking stats.
   * **Post-Match Summary & Shareable Story Generator:**
     * Displays Individual/Team winner, Team MVPs, and comparative charts.
     * **"Share Story" Button:** Renders an instant 9:16 vertical graphic card (Strava/Spotify Wrapped style) with player score, strikes, alley name, and platform watermark for one-tap sharing to Instagram Stories & WhatsApp Status.
   * **Follower Live Stream:** Live frame-by-frame updates pushed to all followers of participating players.
2. **Live Tournaments (`/scores/tournaments`):**
   * Supports **Round Robin** and **Group Stages** (with optional conversion to Round Robin after $X$ rounds).
   * Toggle between *Cumulative Score* vs. *Reset to 0 per round*.
   * **Unified Standings Table:** Round-wise scores, Penalty/Bonus points column (with reason tooltip), Cumulative Total, and expandable team rosters.
   * **Organizer Controls:** Award/penalize points, advance top $N$ teams, or mark any round as the **Final Round**.
   * **Tournament Insights:** Live total strikes, venue details, and assigned scorekeeper.

### C. Network Module
1. **Community Feed (`/network/community`):**
   * Instagram/X-style social feed for organizers, players, and admins with Google/Meta native ad injections (hidden for Plus members).
2. **Interactive Guides (`/network/guides/*`):**
   * Video + step-by-step written tutorials for *How to Host a Tournament*, *How to Score Live*, and *How to Scan the Score Screen at Match End*.

### D. Book Module & Alley Partner Portal
1. **Bowling Alley Booking (`/book/alleys`):**
   * Alley cards showing photo galleries, Google Reviews, **"King of the Alley"** weekly/monthly top scorer badge, and **Dynamic Off-Peak Pricing** tags (e.g., *Mon–Thu 12 PM – 4 PM Happy Hours*).
   * **Interactive Lane & Add-On Picker:** Select exact lane numbers, time duration, player count (max 10), **Shoe Rentals (by size)**, and **Food/Beverage Combos**.
   * **Checkout & Split-Bill:** Auto-applies **₹25 off per user** for first-time users on regular bookings, plus an option to generate a **"Split Payment Link"** so up to 10 friends can pay their individual share via UPI.
2. **Alley Owner Self-Serve Dashboard (`/partner/dashboard`):**
   * Dedicated mobile-friendly portal for approved bowling alleys to block lanes for walk-ins, scan/verify customer QR booking tickets, configure off-peak discounts, and view payout reports.
3. **Score Keeper / Organizer Booking (`/book/organizers`):**
   * Marketplace directory displaying verified scorekeepers, average star ratings, reviews, and tournament booking flows.

### E. Profile Module (`/profile/stats`, `/profile/squads`, `/profile/awards`)
* **Player Stats:** High score, average, strike/spare %, match history (filtered by *Verified* vs. *Unverified*), and Plus-member deep analytics.
* **Squads / Clubs:** Create/manage permanent bowling squads with custom logos and rosters.
* **Awards & Recognition:** Digital trophy cabinet including tournament medals and **"King of the Alley"** venue crowns.