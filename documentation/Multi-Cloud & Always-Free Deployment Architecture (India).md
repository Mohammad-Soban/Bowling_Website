# Multi-Cloud & Always-Free Deployment Architecture (India)

## 1. Strategy: Zero-Cost Multi-Cloud Stacking
Since Alibaba Cloud is unavailable/unsuitable for India and you want to maximize **Always Free** cloud tiers with high availability, the optimal approach is **Multi-Cloud Stacking**: separating Frontend, Backend Compute, Database, Cache, and Object Storage across specialized providers that offer generous **permanent free tiers** with Indian (Mumbai/Hyderabad) or low-latency Asian edge regions.

---

## 2. Cloud Provider Stack Breakdown (₹0 / Month Baseline)

### Layer 1: Compute & Backend APIs — **Oracle Cloud Infrastructure (OCI) Always Free**
* **Available Indian Regions:** **Mumbai (`ap-mumbai-1`)** and **Hyderabad (`ap-hyderabad-1`)** — ultra-low latency (< 25ms) across India.
* **What You Get Always Free:**
  * **Arm-based Ampere A1 Compute:** Up to **4 OCPUs and 24 GB RAM** total (can be split into two `2 OCPU / 12 GB RAM` VMs across Mumbai & Hyderabad for active-active high availability!).
  * **2 AMD Micro VMs:** `1/8 OCPU, 1 GB RAM` each (ideal for running Nginx reverse proxy, background workers, or monitoring).
  * **200 GB Block Volume Storage** + **10 TB/month Outbound Data Transfer** (massive free bandwidth compared to AWS/GCP).
* **What to Host Here:**
  * Your **NestJS Backend API**, **Socket.io Real-Time Server**, and **BullMQ Workers** containerized via Docker.

### Layer 2: Frontend Web Hosting & Global CDN — **Cloudflare Pages** (or **Vercel Hobby**)
* **Edge Locations in India:** Mumbai, Delhi, Chennai, Bengaluru, Hyderabad, Ahmedabad, Kolkata.
* **What You Get Always Free:**
  * **Cloudflare Pages:** Unlimited sites, **unlimited static requests**, and **unlimited bandwidth** (zero surprise bills even if a tournament goes viral).
  * **Cloudflare DNS & DDoS Protection:** Free SSL certificates, WAF protection, and intelligent load balancing between your Mumbai and Hyderabad Oracle VMs.
* **What to Host Here:**
  * Your **Next.js Frontend** (configured with edge caching) and static assets.

### Layer 3: Relational Database (PostgreSQL) — **Neon** or **Supabase** (with OCI Backup)
* **Regions:** AWS Mumbai (`ap-south-1`) supported on both Neon and Supabase.
* **What You Get Always Free:**
  * **Neon Free Tier:** 0.5 GB storage, autoscaling compute, point-in-time restore, and database branching.
  * **Supabase Free Tier:** 500 MB PostgreSQL database + built-in Auth/Realtime backups.
  * *Pro Scaling Tip:* Once your database grows beyond 500 MB, simply spin up a self-hosted **PostgreSQL 16** container on one of your **Oracle Cloud Ampere VMs (24 GB RAM / 200 GB storage)** with automated daily backups to Cloudflare R2—giving you 100+ GB of database storage for ₹0.

### Layer 4: In-Memory Cache & Lane Locks — **Upstash Redis** (or Self-Hosted Redis)
* **Region:** Mumbai (`ap-south-1`).
* **What You Get Always Free:**
  * **Upstash Free Tier:** 10,000 commands/day, 256 MB memory—ideal for distributed 5-minute lane booking locks and rate limiting. (Can also run a local Redis container inside your 24 GB Oracle VM for unlimited commands/sec).

### Layer 5: Media, Scoreboard Photos & Story Cards — **Cloudflare R2**
* **What You Get Always Free:**
  * **10 GB Object Storage/month**
  * **Zero Egress Fees (₹0 bandwidth cost)** — Crucial when thousands of users view alley photos, offline scoreboard proofs, and 9:16 match story cards.

### Layer 6: CI/CD & Auxiliary Services — **IBM Cloud Lite / GitHub Actions**
* **GitHub Actions:** 2,000 free CI/CD minutes/month to automatically build Docker images and deploy to Oracle Cloud on every `git push`.
* **IBM Cloud Lite (Always Free):** Can be stacked as a secondary failover microservice host (Code Engine free tier: 100,000 vCPU-seconds/month) or for hosting lightweight webhook receivers (Cashfree/Razorpay payment webhooks) so payment confirmations never drop even during main server updates.

---

## 3. High-Availability Multi-Cloud Architecture Diagram

```mermaid
flowchart TD
    Users["Users (Web, Android APK, iOS IPA)"] --> CF["Cloudflare DNS, CDN & DDoS Protection (India Edge)"]
    
    CF -->|Static & SSR Pages| CFPages["Cloudflare Pages (Next.js Frontend)"]
    CF -->|API & WebSockets| CFLB["Cloudflare Load Balancer / Failover"]
    
    CFLB -->|Primary Traffic| OCIMumbai["Oracle Cloud Mumbai (Ampere VM: NestJS + Socket.io)"]
    CFLB -->|Failover Traffic| OCIHyd["Oracle Cloud Hyderabad (Ampere VM: NestJS + Workers)"]
    CFLB -->|Payment Webhooks| IBM["IBM Cloud Lite (Code Engine Webhook Receiver)"]
    
    OCIMumbai & OCIHyd --> PG["PostgreSQL (Neon Mumbai / Self-Hosted on OCI 200GB)"]
    OCIMumbai & OCIHyd --> Redis["Redis (Upstash Mumbai / Local OCI Container)"]
    OCIMumbai & OCIHyd --> R2["Cloudflare R2 (10GB Free Storage, ₹0 Egress)"]
```

---

## 4. Android & iOS Build Pipeline (Zero-Cost)
* **Android (`.apk` / `.aab`):** Compiled using **Capacitor CLI + Gradle** via **GitHub Actions** (free Linux runners). Published on **Google Play Store** (one-time $25 / ~₹2,100 developer fee).
* **iOS (`.ipa`):** Compiled using **Capacitor + Xcode** on **GitHub Actions macOS runners** (or local Mac) and distributed via **TestFlight / Apple App Store**.