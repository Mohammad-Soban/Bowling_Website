export interface PricingRuleInput {
  ruleName: string
  daysOfWeek: number[] // 0 = Sun ... 6 = Sat
  startTime: string // HH:MM
  endTime: string // HH:MM
  discountedHourlyRate: number
  isActive: boolean
}

export interface AddonChargeInput {
  unitPrice: number
  quantity: number
}

export interface BookingQuoteInput {
  baseHourlyRate: number
  bookingDate: string // YYYY-MM-DD
  startTime: string // HH:MM
  durationHours: number
  laneCount: number
  playerCount: number
  isFirstTimeUser: boolean
  pricingRules: PricingRuleInput[]
  addons: AddonChargeInput[]
}

export interface BookingQuoteBreakdown {
  effectiveHourlyRate: number
  appliedPricingRule: string | null
  laneSubtotal: number
  addonsSubtotal: number
  firstTimeDiscount: number
  totalAmount: number
  perPlayerShare: number
}

function toMinutes(time: string): number {
  const [hh, mm] = time.split(':').map((part) => Number.parseInt(part, 10))
  return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0)
}

export function calculateBookingQuote(input: BookingQuoteInput): BookingQuoteBreakdown {
  if (input.playerCount < 1 || input.playerCount > 10) {
    throw new RangeError('Player count per booking must be between 1 and 10.')
  }
  if (input.laneCount < 1) {
    throw new RangeError('At least one lane must be selected.')
  }
  if (input.durationHours < 1) {
    throw new RangeError('Duration must be at least 1 hour.')
  }

  const dateObj = new Date(`${input.bookingDate}T00:00:00`)
  const dayOfWeek = Number.isNaN(dateObj.getTime()) ? -1 : dateObj.getDay()
  const slotStartMin = toMinutes(input.startTime)

  let effectiveHourlyRate = input.baseHourlyRate
  let appliedPricingRule: string | null = null

  for (const rule of input.pricingRules) {
    if (!rule.isActive) continue
    if (!rule.daysOfWeek.includes(dayOfWeek)) continue
    const ruleStart = toMinutes(rule.startTime)
    const ruleEnd = toMinutes(rule.endTime)
    if (slotStartMin >= ruleStart && slotStartMin < ruleEnd) {
      if (rule.discountedHourlyRate < effectiveHourlyRate) {
        effectiveHourlyRate = rule.discountedHourlyRate
        appliedPricingRule = rule.ruleName
      }
    }
  }

  const laneSubtotal = Math.round(effectiveHourlyRate * input.durationHours * input.laneCount * 100) / 100
  const addonsSubtotal =
    Math.round(
      input.addons.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100,
    ) / 100

  // ₹25 off per user (up to 10 players) on regular slots for first-time bookers
  const isRegularSlot = appliedPricingRule === null
  const firstTimeDiscount =
    input.isFirstTimeUser && isRegularSlot ? Math.min(input.playerCount, 10) * 25 : 0

  const totalAmount = Math.max(0, Math.round((laneSubtotal + addonsSubtotal - firstTimeDiscount) * 100) / 100)
  const perPlayerShare = Math.round((totalAmount / input.playerCount) * 100) / 100

  return {
    effectiveHourlyRate,
    appliedPricingRule,
    laneSubtotal,
    addonsSubtotal,
    firstTimeDiscount,
    totalAmount,
    perPlayerShare,
  }
}
