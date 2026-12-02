import type {
  AlleyAddonCategory,
  AwardType,
  MatchStatus,
  PaymentStatus,
  ScorekeeperBookingStatus,
  ScoringMode,
  SplitShareStatus,
  SubscriptionPlanTier,
  SubscriptionStatus,
  TournamentFormat,
  TournamentStatus,
  UserRole,
} from './enums'

export interface UserDTO {
  id: string
  phoneNumber: string
  fullName: string
  displayAbbr: string | null
  role: UserRole
  isShadowAccount: boolean
  isPlusMember: boolean
  plusExpiryDate: string | null
  createdAt: string
}

export interface PlayerStatsDTO {
  userId: string
  totalGames: number
  verifiedGames: number
  totalPins: number
  highScore: number
  verifiedHighScore: number
  totalStrikes: number
  totalSpares: number
  averageScore: number
}

export interface SquadMemberDTO {
  squadId: string
  userId: string
  joinedAt: string
  user?: Pick<UserDTO, 'id' | 'fullName' | 'displayAbbr' | 'phoneNumber'>
}

export interface SquadDTO {
  id: string
  name: string
  logoUrl: string | null
  captainId: string
  createdAt: string
  members?: SquadMemberDTO[]
}

export interface AwardDTO {
  id: string
  userId: string
  alleyId: string | null
  tournamentId: string | null
  awardType: AwardType
  title: string
  awardedAt: string
  alleyName?: string | null
}

export interface AlleyPricingRuleDTO {
  id: string
  alleyId: string
  ruleName: string
  daysOfWeek: number[]
  startTime: string
  endTime: string
  discountedHourlyRate: number
  isActive: boolean
}

export interface AlleyAddonDTO {
  id: string
  alleyId: string
  category: AlleyAddonCategory
  name: string
  price: number
  metadata: Record<string, unknown>
}

export interface AlleyLaneBlockDTO {
  id: string
  alleyId: string
  laneNumbers: number[]
  blockDate: string
  startTime: string
  endTime: string
  reason: string
}

export interface KingOfAlleyEntryDTO {
  userId: string
  fullName: string
  displayAbbr: string | null
  score: number
  strikesCount: number
  completedAt: string
  period: 'WEEKLY' | 'MONTHLY'
}

export interface BowlingAlleyDTO {
  id: string
  ownerUserId: string | null
  name: string
  city: string
  address: string
  latitude: number
  longitude: number
  totalLanes: number
  baseHourlyRate: number
  googlePlaceId: string | null
  rating: number
  reviewCount: number
  photos: string[]
  isPartnered: boolean
  pricingRules?: AlleyPricingRuleDTO[]
  addons?: AlleyAddonDTO[]
  kingOfAlleyWeekly?: KingOfAlleyEntryDTO | null
  kingOfAlleyMonthly?: KingOfAlleyEntryDTO | null
}

export interface SelectedAddonItem {
  addonId: string
  name: string
  category: AlleyAddonCategory
  quantity: number
  unitPrice: number
  shoeSize?: string
}

export interface BookingSplitShareDTO {
  id: string
  bookingId: string
  splitToken: string
  payerName: string
  payerPhone: string
  amountDue: number
  paymentLinkUrl: string
  status: SplitShareStatus
  gatewayTxnId: string | null
}

export interface LaneBookingDTO {
  id: string
  userId: string
  alleyId: string
  alleyName?: string
  bookingDate: string
  startTime: string
  durationHours: number
  selectedLanes: number[]
  playerCount: number
  selectedAddons: SelectedAddonItem[]
  discountApplied: number
  totalAmount: number
  isSplitPayment: boolean
  qrTicketCode: string
  isCheckedIn: boolean
  paymentStatus: PaymentStatus
  splitShares?: BookingSplitShareDTO[]
  createdAt: string
}

export interface ScorekeeperProfileDTO {
  userId: string
  fullName: string
  displayAbbr: string | null
  bio: string
  ratePerEvent: number
  averageRating: number
  totalReviews: number
  isVerified: boolean
}

export interface ScorekeeperBookingDTO {
  id: string
  organizerId: string
  scorekeeperId: string
  tournamentId: string | null
  alleyId: string
  alleyName?: string
  scorekeeperName?: string
  eventDate: string
  status: ScorekeeperBookingStatus
  ratingGiven: number | null
  reviewText: string | null
}

export interface MatchParticipantDTO {
  id: string
  matchId: string
  matchTeamId: string | null
  userId: string
  playerNameSnapshot: string
  abbrSnapshot: string
  frameData: unknown
  finalScore: number
  strikesCount: number
  sparesCount?: number
  isTeamMvp: boolean
}

export interface MatchTeamDTO {
  id: string
  matchId: string
  squadId: string | null
  teamName: string
  totalScore: number
  isWinner: boolean
  participants?: MatchParticipantDTO[]
}

export interface MatchDTO {
  id: string
  tournamentId: string | null
  roundNumber: number | null
  alleyId: string | null
  alleyName?: string | null
  creatorLat: number | null
  creatorLng: number | null
  isVenueVerified: boolean
  isTeamMatch: boolean
  scoringMode: ScoringMode
  status: MatchStatus
  confirmedByUserId: string | null
  offlineScreenImageUrl: string | null
  storyCardUrl: string | null
  completedAt: string | null
  createdAt: string
  teams: MatchTeamDTO[]
  participants: MatchParticipantDTO[]
}

export interface TournamentRoundScoreDTO {
  id: string
  tournamentId: string
  tournamentTeamId: string
  roundNumber: number
  roundScore: number
  penaltyOrBonusPoints: number
  adjustmentReason: string | null
}

export interface TournamentTeamDTO {
  id: string
  tournamentId: string
  squadId: string | null
  teamName: string
  groupName: string | null
  isEliminated: boolean
  cumulativeScore: number
  roundScores?: TournamentRoundScoreDTO[]
}

export interface TournamentDTO {
  id: string
  title: string
  alleyId: string
  alleyName?: string
  organizerId: string
  assignedScorekeeperId: string | null
  scorekeeperName?: string | null
  format: TournamentFormat
  convertedToRrAtRound: number | null
  isCumulativeScoring: boolean
  currentRound: number
  status: TournamentStatus
  totalStrikes?: number
  teams: TournamentTeamDTO[]
  roundScores: TournamentRoundScoreDTO[]
}

export interface CommunityPostDTO {
  id: string
  authorId: string
  authorName: string
  authorAbbr: string | null
  authorRole: UserRole
  content: string
  mediaUrls: string[]
  isSponsoredAd: boolean
  likesCount: number
  createdAt: string
}

export interface SubscriptionDTO {
  id: string
  userId: string
  planTier: SubscriptionPlanTier
  amountPaid: number
  startsAt: string
  endsAt: string
  status: SubscriptionStatus
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  timestamp: string
}
