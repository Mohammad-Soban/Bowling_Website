# Database Schema & Management Plan

## 1. Database Architecture Strategy
* **Primary Relational Database:** **PostgreSQL** (hosted on Neon / Supabase / Oracle Cloud Always Free Compute) — Enforces ACID compliance for bookings, split payments, tournament standings, and verified leaderboards.
* **Cache & Real-Time Locks:** **Redis** (Upstash Free Tier / Self-hosted on Oracle Always Free) — Manages 5-minute lane locks, live score pub/sub, and API rate limiting.
* **Object Storage:** **Cloudflare R2** (10 GB Always Free, zero egress fees) — Stores offline scoreboard photos, squad logos, generated 9:16 match story cards, and alley photos.

---

## 2. Core PostgreSQL Tables

### 1. Users, Squads & Social Graph
* **`users`**: `id` (UUID, PK), `phone_number` (VARCHAR, Unique), `full_name` (VARCHAR), `display_abbr` (VARCHAR(4)), `role` (ENUM: `PLAYER`, `ORGANIZER`, `ALLEY_OWNER`, `ADMIN`), `is_shadow_account` (BOOLEAN), `is_plus_member` (BOOLEAN), `plus_expiry_date` (TIMESTAMP), `created_at` (TIMESTAMP)
* **`user_follows`**: `follower_id` (UUID, FK), `following_id` (UUID, FK), `created_at` (TIMESTAMP)
* **`squads`**: `id` (UUID, PK), `name` (VARCHAR), `logo_url` (TEXT), `captain_id` (UUID, FK -> `users.id`), `created_at` (TIMESTAMP)
* **`squad_members`**: `squad_id` (UUID, FK), `user_id` (UUID, FK), `joined_at` (TIMESTAMP)
* **`player_stats`**: `user_id` (UUID, PK/FK), `total_games` (INT), `verified_games` (INT), `total_pins` (BIGINT), `high_score` (INT), `verified_high_score` (INT), `total_strikes` (INT), `total_spares` (INT), `average_score` (DECIMAL(5,2))
* **`awards`**: `id` (UUID, PK), `user_id` (UUID, FK), `alley_id` (UUID, FK, Nullable), `tournament_id` (UUID, FK, Nullable), `award_type` (ENUM: `TOURNAMENT_WIN`, `KING_OF_ALLEY_WEEKLY`, `KING_OF_ALLEY_MONTHLY`, `300_CLUB`), `title` (VARCHAR), `awarded_at` (TIMESTAMP)

### 2. Bowling Alleys, Pricing Rules & Bookings
* **`bowling_alleys`**: `id` (UUID, PK), `owner_user_id` (UUID, FK, Nullable), `name` (VARCHAR), `city` (VARCHAR), `address` (TEXT), `latitude` (DECIMAL), `longitude` (DECIMAL), `total_lanes` (INT), `base_hourly_rate` (DECIMAL), `google_place_id` (VARCHAR), `photos` (JSONB), `is_partnered` (BOOLEAN)
* **`alley_pricing_rules`**: `id` (UUID, PK), `alley_id` (UUID, FK), `rule_name` (VARCHAR — e.g., `'Weekday Happy Hours'`), `days_of_week` (INT[]), `start_time` (TIME), `end_time` (TIME), `discounted_hourly_rate` (DECIMAL), `is_active` (BOOLEAN)
* **`alley_addons`**: `id` (UUID, PK), `alley_id` (UUID, FK), `category` (ENUM: `SHOE_RENTAL`, `FOOD_COMBO`), `name` (VARCHAR), `price` (DECIMAL), `metadata` (JSONB — e.g., available shoe sizes)
* **`alley_lane_blocks`**: `id` (UUID, PK), `alley_id` (UUID, FK), `lane_numbers` (INT[]), `block_date` (DATE), `start_time` (TIME), `end_time` (TIME), `reason` (VARCHAR — e.g., `'Walk-in Group'`, `'Lane Maintenance'`)
* **`lane_bookings`**: `id` (UUID, PK), `user_id` (UUID, FK), `alley_id` (UUID, FK), `booking_date` (DATE), `start_time` (TIME), `duration_hours` (INT), `selected_lanes` (INT[]), `player_count` (INT, Check `<= 10`), `selected_addons` (JSONB), `discount_applied` (DECIMAL), `total_amount` (DECIMAL), `is_split_payment` (BOOLEAN), `qr_ticket_code` (VARCHAR, Unique), `is_checked_in` (BOOLEAN), `payment_status` (ENUM: `PENDING`, `PARTIAL`, `PAID`, `REFUNDED`)
* **`booking_split_shares`**: `id` (UUID, PK), `booking_id` (UUID, FK), `payer_name` (VARCHAR), `payer_phone` (VARCHAR), `amount_due` (DECIMAL), `payment_link_url` (TEXT), `status` (ENUM: `PENDING`, `PAID`), `gateway_txn_id` (VARCHAR)

### 3. Scorekeepers, Matches & Tournaments
* **`scorekeeper_profiles`**: `user_id` (UUID, PK/FK), `bio` (TEXT), `rate_per_event` (DECIMAL), `average_rating` (DECIMAL(3,2)), `total_reviews` (INT), `is_verified` (BOOLEAN)
* **`scorekeeper_bookings`**: `id` (UUID, PK), `organizer_id` (UUID, FK), `scorekeeper_id` (UUID, FK), `tournament_id` (UUID, FK, Nullable), `alley_id` (UUID, FK), `event_date` (DATE), `status` (ENUM: `REQUESTED`, `CONFIRMED`, `COMPLETED`), `rating_given` (INT), `review_text` (TEXT)
* **`matches`**: `id` (UUID, PK), `tournament_id` (UUID, FK, Nullable), `round_number` (INT, Nullable), `alley_id` (UUID, FK, Nullable), `creator_lat` (DECIMAL), `creator_lng` (DECIMAL), `is_venue_verified` (BOOLEAN), `is_team_match` (BOOLEAN), `scoring_mode` (ENUM: `FRAME_BY_FRAME`, `FINAL_TOTAL`), `status` (ENUM: `LIVE`, `PENDING_CONFIRMATION`, `COMPLETED`), `confirmed_by_user_id` (UUID, FK, Nullable), `offline_screen_image_url` (TEXT), `story_card_url` (TEXT), `completed_at` (TIMESTAMP)
* **`match_teams`**: `id` (UUID, PK), `match_id` (UUID, FK), `squad_id` (UUID, FK, Nullable), `team_name` (VARCHAR), `total_score` (INT), `is_winner` (BOOLEAN)
* **`match_participants`**: `id` (UUID, PK), `match_id` (UUID, FK), `match_team_id` (UUID, FK, Nullable), `user_id` (UUID, FK), `player_name_snapshot` (VARCHAR), `abbr_snapshot` (VARCHAR(4)), `frame_data` (JSONB), `final_score` (INT), `strikes_count` (INT), `is_team_mvp` (BOOLEAN)
* **`tournaments`**: `id` (UUID, PK), `title` (VARCHAR), `alley_id` (UUID, FK), `organizer_id` (UUID, FK), `assigned_scorekeeper_id` (UUID, FK, Nullable), `format` (ENUM: `ROUND_ROBIN`, `GROUP_STAGE`), `converted_to_rr_at_round` (INT, Nullable), `is_cumulative_scoring` (BOOLEAN), `current_round` (INT), `status` (ENUM: `UPCOMING`, `LIVE`, `COMPLETED`)
* **`tournament_teams`**: `id` (UUID, PK), `tournament_id` (UUID, FK), `squad_id` (UUID, FK, Nullable), `team_name` (VARCHAR), `group_name` (VARCHAR, Nullable), `is_eliminated` (BOOLEAN), `cumulative_score` (INT)
* **`tournament_round_scores`**: `id` (UUID, PK), `tournament_id` (UUID, FK), `tournament_team_id` (UUID, FK), `round_number` (INT), `round_score` (INT), `penalty_or_bonus_points` (INT), `adjustment_reason` (TEXT)
* **`community_posts`**: `id` (UUID, PK), `author_id` (UUID, FK), `content` (TEXT), `media_urls` (TEXT[]), `is_sponsored_ad` (BOOLEAN), `likes_count` (INT), `created_at` (TIMESTAMP)
* **`subscriptions`**: `id` (UUID, PK), `user_id` (UUID, FK), `plan_tier` (ENUM: `INTRO_3M_100`, `REGULAR_3M_200`), `amount_paid` (DECIMAL), `starts_at` (TIMESTAMP), `ends_at` (TIMESTAMP), `status` (ENUM: `ACTIVE`, `EXPIRED`)

---

## 3. Entity-Relationship (ER) Schema Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_FOLLOWS : "follows / followed by"
    USERS ||--|| PLAYER_STATS : "has lifetime"
    USERS ||--o{ AWARDS : "earns"
    USERS ||--o{ SQUAD_MEMBERS : "belongs to"
    SQUADS ||--o{ SQUAD_MEMBERS : "contains"
    USERS ||--o| SCOREKEEPER_PROFILES : "can be"
    USERS ||--o{ SUBSCRIPTIONS : "subscribes"
    USERS ||--o{ COMMUNITY_POSTS : "authors"

    BOWLING_ALLEYS ||--o{ ALLEY_PRICING_RULES : "defines off-peak"
    BOWLING_ALLEYS ||--o{ ALLEY_ADDONS : "offers shoes/F&B"
    BOWLING_ALLEYS ||--o{ ALLEY_LANE_BLOCKS : "blocks walk-ins"
    BOWLING_ALLEYS ||--o{ LANE_BOOKINGS : "hosts"
    USERS ||--o{ LANE_BOOKINGS : "books"
    LANE_BOOKINGS ||--o{ BOOKING_SPLIT_SHARES : "splits bill into"

    BOWLING_ALLEYS ||--o{ TOURNAMENTS : "venues"
    USERS ||--o{ TOURNAMENTS : "organizes"
    TOURNAMENTS ||--o{ TOURNAMENT_TEAMS : "registers"
    TOURNAMENT_TEAMS ||--o{ TOURNAMENT_ROUND_SCORES : "scores per round"
    TOURNAMENTS ||--o{ MATCHES : "schedules"

    BOWLING_ALLEYS ||--o{ MATCHES : "GPS verifies"
    MATCHES ||--o{ MATCH_TEAMS : "includes"
    MATCHES ||--o{ MATCH_PARTICIPANTS : "tracks"
    MATCH_TEAMS ||--o{ MATCH_PARTICIPANTS : "groups"
    USERS ||--o{ MATCH_PARTICIPANTS : "plays as"

    USERS ||--o{ SCOREKEEPER_BOOKINGS : "hires / hired"
    TOURNAMENTS ||--o{ SCOREKEEPER_BOOKINGS : "staffed by"
```