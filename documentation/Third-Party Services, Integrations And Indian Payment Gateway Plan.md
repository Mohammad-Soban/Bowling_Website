# Third-Party Services, Integrations & Advertising Plan

## 1. Best & Lowest-Cost Payment Gateways for India

To support **lane bookings**, **split-bill UPI links (up to 10 friends)**, **scorekeeper bookings**, and **recurring Plus subscriptions (₹100 / ₹200 per 3 months)**:

### Primary Choice: **Cashfree Payments**
* **Lowest Transaction Cost in India:**
  * **UPI (GPay, PhonePe, Paytm, BHIM):** **0% – 0.30%** MDR (Zero fee on standard startup UPI tiers; since 75%+ of youth/sports bookings in India are paid via UPI, your gateway fees stay near zero).
  * **RuPay Debit Cards:** **0%** MDR.
  * **Credit Cards & Netbanking:** **~1.75% – 1.95%** + GST.
* **Built-In Features Needed for Your Platform:**
  * **Cashfree Payment Links API:** Directly powers the **Group Split-Bill Checkout**—generates individual UPI payment links for each of the 10 players and sends webhooks as each friend pays.
  * **Cashfree Subscriptions (UPI AutoPay):** Automates the ₹100 (first 3 months) -> ₹200 (subsequent 3 months) recurring billing cycle.
  * **Easy Split:** Automatically routes booking payouts to the partnered bowling alley's bank account while retaining your platform commission.

### Secondary / Backup Choice: **Razorpay**
* **Fees:** Standard **2.00%** + GST (negotiable with volume).
* **Use Case:** Keep as a hot-swappable fallback gateway in case Cashfree experiences downtime during peak weekend booking hours.

---

## 2. Google & Meta Advertising Integration (Monetization & User Acquisition)

### A. Monetizing Free Users via Ads (Hidden for Plus Members)
1. **Web Application (Next.js):**
   * **Google AdSense:** Place responsive Display & In-Feed ad units inside the *Community Feed*, *Live Scores list*, and *Home Page*.
   * **Meta Audience Network (Web):** High-CPM native banner placements tailored to sports/gaming demographics.
2. **Android & iOS App (Capacitor):**
   * **Google AdMob (`@capacitor-community/admob`):**
     * **Banner Ads:** Docked cleanly above the Instagram-style bottom navigation bar on free accounts.
     * **Interstitial Ads:** Shown selectively after a user finishes viewing a completed match summary (capped at 1 per session so UX stays smooth).
   * **Meta Audience Network SDK:** Mediated through Google AdMob Bidding to maximize eCPM fill rates in India.
3. **Ad-Free Toggle Logic:**
   * Simply wrap all `<AdBanner />` components in `if (!user?.is_plus_member)`—giving users a clear, immediate visual incentive to buy the **₹100 / 3-month Plus Membership**.

### B. Running Growth Ads (Google Ads & Meta Pixel)
* **Meta Pixel + Conversions API (CAPI):** Track `Lead` (Alley Partner form), `InitiateCheckout` (Lane booking), and `Subscribe` (Plus membership) to run hyper-local Instagram/Facebook Reels ads targeting 18–35-year-olds within 10 km of partnered bowling alleys.
* **Google Tag Manager (GTM):** Track local search conversions (*"bowling alley near me"*).

---

## 3. Location, Maps, Communication & Media Services
* **Google Places API & Maps JS API:**
  * Powers the **GPS Haversine Venue Verification** (`Venue Verified` badge) and fetches Google Reviews & Photos for partnered alleys (cached in PostgreSQL every 24 hours to stay within Google's **$200/month free credit**).
* **SMS & WhatsApp OTP / Split-Bill Links (MSG91 or Gupshup):**
  * Indian DLT-compliant SMS OTPs (~₹0.15/SMS) for login and **Dual-Captain Final Score Confirmation**, plus WhatsApp messages for sharing split-payment links and QR booking tickets.
* **Push Notifications (Firebase Cloud Messaging - FCM):**
  * **100% Free** unlimited push notifications for Web, Android, and iOS (alerts followers when a player starts a live game or wins *King of the Alley*).