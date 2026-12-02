import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateFrameScores,
  summarizeGameFrames,
  validateQuickScore,
  haversineDistanceMeters,
  isVenueVerified,
  generateRoundRobinSchedule,
  calculateBookingQuote,
  evaluateMatchMvpAndWinners,
} from './index'

test('perfect 300 game calculates 12 strikes and score 300', () => {
  const frames = [
    ...Array.from({ length: 9 }, () => ({ firstRoll: 10 })),
    { firstRoll: 10, secondRoll: 10, thirdRoll: 10 },
  ]
  const results = calculateFrameScores(frames)
  assert.equal(results[9].cumulativeScore, 300)
  const summary = summarizeGameFrames(frames)
  assert.equal(summary.totalScore, 300)
  assert.equal(summary.strikesCount, 12)
  assert.equal(summary.sparesCount, 0)
})

test('quick score validator enforces 0..300 and 0..12 strikes', () => {
  assert.deepEqual(validateQuickScore({ totalScore: 212, strikes: 7 }), {
    totalScore: 212,
    strikes: 7,
  })
  assert.throws(() => validateQuickScore({ totalScore: 301, strikes: 12 }))
  assert.throws(() => validateQuickScore({ totalScore: 300, strikes: 11 }))
})

test('GPS Haversine verification enforces 150m radius', () => {
  const alley = { latitude: 12.978369, longitude: 77.640836 }
  const inside = { latitude: 12.9788, longitude: 77.641 }
  const outside = { latitude: 12.99, longitude: 77.66 }
  assert.ok(haversineDistanceMeters(inside, alley) < 150)
  assert.equal(isVenueVerified(inside, alley), true)
  assert.equal(isVenueVerified(outside, alley), false)
})

test('Round robin schedule generates N*(N-1)/2 pairings for 4 teams', () => {
  const pairings = generateRoundRobinSchedule(['t1', 't2', 't3', 't4'])
  assert.equal(pairings.length, 6)
})

test('Booking pricing applies off-peak happy hours or first-time discount', () => {
  const happyHourQuote = calculateBookingQuote({
    baseHourlyRate: 400,
    bookingDate: '2026-11-30', // Monday
    startTime: '14:00',
    durationHours: 2,
    laneCount: 1,
    playerCount: 4,
    isFirstTimeUser: true,
    pricingRules: [
      {
        ruleName: 'Weekday Happy Hours',
        daysOfWeek: [1, 2, 3, 4],
        startTime: '12:00',
        endTime: '16:00',
        discountedHourlyRate: 280,
        isActive: true,
      },
    ],
    addons: [{ unitPrice: 60, quantity: 4 }],
  })
  assert.equal(happyHourQuote.appliedPricingRule, 'Weekday Happy Hours')
  assert.equal(happyHourQuote.laneSubtotal, 560)
  assert.equal(happyHourQuote.addonsSubtotal, 240)
  assert.equal(happyHourQuote.totalAmount, 800)

  const regularFirstTime = calculateBookingQuote({
    baseHourlyRate: 400,
    bookingDate: '2026-11-29', // Sunday
    startTime: '18:00',
    durationHours: 1,
    laneCount: 1,
    playerCount: 4,
    isFirstTimeUser: true,
    pricingRules: [],
    addons: [],
  })
  assert.equal(regularFirstTime.firstTimeDiscount, 100)
  assert.equal(regularFirstTime.totalAmount, 300)
})

test('MVP evaluator picks winning team and per-team MVP', () => {
  const res = evaluateMatchMvpAndWinners([
    { participantId: 'p1', teamId: 't1', finalScore: 185, strikesCount: 5 },
    { participantId: 'p2', teamId: 't1', finalScore: 150, strikesCount: 2 },
    { participantId: 'p3', teamId: 't2', finalScore: 160, strikesCount: 3 },
  ])
  assert.deepEqual(res.winningTeamIds, ['t1'])
  assert.deepEqual(res.mvpParticipantIds, ['p1', 'p3'])
})
