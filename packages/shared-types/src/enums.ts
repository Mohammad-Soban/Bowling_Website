export const UserRole = {
  PLAYER: 'PLAYER',
  ORGANIZER: 'ORGANIZER',
  ALLEY_OWNER: 'ALLEY_OWNER',
  ADMIN: 'ADMIN',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const AwardType = {
  TOURNAMENT_WIN: 'TOURNAMENT_WIN',
  KING_OF_ALLEY_WEEKLY: 'KING_OF_ALLEY_WEEKLY',
  KING_OF_ALLEY_MONTHLY: 'KING_OF_ALLEY_MONTHLY',
  CLUB_300: '300_CLUB',
} as const
export type AwardType = (typeof AwardType)[keyof typeof AwardType]

export const AlleyAddonCategory = {
  SHOE_RENTAL: 'SHOE_RENTAL',
  FOOD_COMBO: 'FOOD_COMBO',
} as const
export type AlleyAddonCategory = (typeof AlleyAddonCategory)[keyof typeof AlleyAddonCategory]

export const PaymentStatus = {
  PENDING: 'PENDING',
  PARTIAL: 'PARTIAL',
  PAID: 'PAID',
  REFUNDED: 'REFUNDED',
} as const
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus]

export const SplitShareStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
} as const
export type SplitShareStatus = (typeof SplitShareStatus)[keyof typeof SplitShareStatus]

export const ScorekeeperBookingStatus = {
  REQUESTED: 'REQUESTED',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
} as const
export type ScorekeeperBookingStatus =
  (typeof ScorekeeperBookingStatus)[keyof typeof ScorekeeperBookingStatus]

export const ScoringMode = {
  FRAME_BY_FRAME: 'FRAME_BY_FRAME',
  FINAL_TOTAL: 'FINAL_TOTAL',
} as const
export type ScoringMode = (typeof ScoringMode)[keyof typeof ScoringMode]

export const MatchStatus = {
  LIVE: 'LIVE',
  PENDING_CONFIRMATION: 'PENDING_CONFIRMATION',
  COMPLETED: 'COMPLETED',
} as const
export type MatchStatus = (typeof MatchStatus)[keyof typeof MatchStatus]

export const TournamentFormat = {
  ROUND_ROBIN: 'ROUND_ROBIN',
  GROUP_STAGE: 'GROUP_STAGE',
} as const
export type TournamentFormat = (typeof TournamentFormat)[keyof typeof TournamentFormat]

export const TournamentStatus = {
  UPCOMING: 'UPCOMING',
  LIVE: 'LIVE',
  COMPLETED: 'COMPLETED',
} as const
export type TournamentStatus = (typeof TournamentStatus)[keyof typeof TournamentStatus]

export const SubscriptionPlanTier = {
  INTRO_3M_100: 'INTRO_3M_100',
  REGULAR_3M_200: 'REGULAR_3M_200',
} as const
export type SubscriptionPlanTier =
  (typeof SubscriptionPlanTier)[keyof typeof SubscriptionPlanTier]

export const SubscriptionStatus = {
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
} as const
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus]
