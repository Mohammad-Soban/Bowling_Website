import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Rollcall SQLite3 database...')

  // Clear existing data in dependency order for idempotent seeding
  await prisma.bookingSplitShare.deleteMany()
  await prisma.laneBooking.deleteMany()
  await prisma.alleyLaneBlock.deleteMany()
  await prisma.alleyAddon.deleteMany()
  await prisma.alleyPricingRule.deleteMany()
  await prisma.scorekeeperBooking.deleteMany()
  await prisma.scorekeeperProfile.deleteMany()
  await prisma.matchParticipant.deleteMany()
  await prisma.matchTeam.deleteMany()
  await prisma.match.deleteMany()
  await prisma.tournamentRoundScore.deleteMany()
  await prisma.tournamentTeam.deleteMany()
  await prisma.award.deleteMany()
  await prisma.tournament.deleteMany()
  await prisma.squadMember.deleteMany()
  await prisma.squad.deleteMany()
  await prisma.communityPost.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.userFollow.deleteMany()
  await prisma.playerStats.deleteMany()
  await prisma.bowlingAlley.deleteMany()
  await prisma.partnerLead.deleteMany()
  await prisma.user.deleteMany()

  // 1. Users
  const arjun = await prisma.user.create({
    data: {
      id: 'user-arjun',
      phoneNumber: '9845011111',
      fullName: 'Arjun Kumar',
      displayAbbr: 'ARJ',
      role: 'PLAYER',
      isPlusMember: false,
    },
  })

  const kiran = await prisma.user.create({
    data: {
      id: 'user-kiran',
      phoneNumber: '9845022222',
      fullName: 'Kiran Kulkarni',
      displayAbbr: 'KIR',
      role: 'PLAYER',
      isPlusMember: true,
      plusExpiryDate: new Date(Date.now() + 80 * 24 * 60 * 60 * 1000),
    },
  })

  const rohan = await prisma.user.create({
    data: {
      id: 'user-rohan',
      phoneNumber: '9845033333',
      fullName: 'Rohan Deshmukh',
      displayAbbr: 'ROH',
      role: 'PLAYER',
    },
  })

  const ananya = await prisma.user.create({
    data: {
      id: 'user-ananya',
      phoneNumber: '9845044444',
      fullName: 'Ananya Sharma',
      displayAbbr: 'ANA',
      role: 'PLAYER',
    },
  })

  const vikram = await prisma.user.create({
    data: {
      id: 'user-vikram',
      phoneNumber: '9845055555',
      fullName: 'Vikram Rao',
      displayAbbr: 'VIK',
      role: 'ORGANIZER',
      isPlusMember: true,
      plusExpiryDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
    },
  })

  const meera = await prisma.user.create({
    data: {
      id: 'user-meera',
      phoneNumber: '9845066666',
      fullName: 'Meera Nair',
      displayAbbr: 'MEE',
      role: 'ALLEY_OWNER',
    },
  })

  const siddharth = await prisma.user.create({
    data: {
      id: 'user-siddharth',
      phoneNumber: '9845077777',
      fullName: 'Siddharth Menon',
      displayAbbr: 'SID',
      role: 'ORGANIZER',
    },
  })

  // Follows
  await prisma.userFollow.createMany({
    data: [
      { followerId: arjun.id, followingId: kiran.id },
      { followerId: arjun.id, followingId: rohan.id },
      { followerId: kiran.id, followingId: arjun.id },
      { followerId: ananya.id, followingId: arjun.id },
    ],
  })

  // Player Stats
  await prisma.playerStats.createMany({
    data: [
      {
        userId: arjun.id,
        totalGames: 44,
        verifiedGames: 38,
        totalPins: 6779,
        highScore: 212,
        verifiedHighScore: 212,
        totalStrikes: 142,
        totalSpares: 118,
        averageScore: 178.4,
      },
      {
        userId: kiran.id,
        totalGames: 31,
        verifiedGames: 26,
        totalPins: 5212,
        highScore: 224,
        verifiedHighScore: 208,
        totalStrikes: 116,
        totalSpares: 94,
        averageScore: 168.1,
      },
      {
        userId: rohan.id,
        totalGames: 19,
        verifiedGames: 15,
        totalPins: 2945,
        highScore: 194,
        verifiedHighScore: 194,
        totalStrikes: 61,
        totalSpares: 58,
        averageScore: 155.0,
      },
      {
        userId: ananya.id,
        totalGames: 22,
        verifiedGames: 18,
        totalPins: 3696,
        highScore: 201,
        verifiedHighScore: 201,
        totalStrikes: 80,
        totalSpares: 72,
        averageScore: 168.0,
      },
    ],
  })

  // Scorekeeper Profiles
  await prisma.scorekeeperProfile.createMany({
    data: [
      {
        userId: vikram.id,
        bio: 'Certified Karnataka Bowling League official & live bracket director. 60+ corporate and club tournaments managed.',
        ratePerEvent: 1800,
        averageRating: 4.9,
        totalReviews: 34,
        isVerified: true,
      },
      {
        userId: siddharth.id,
        bio: 'Specialist in Round Robin & Group-Stage tie-breakers, dual-captain verification, and weekend club leagues.',
        ratePerEvent: 1400,
        averageRating: 4.7,
        totalReviews: 19,
        isVerified: true,
      },
    ],
  })

  // 2. Squads
  const strikersSquad = await prisma.squad.create({
    data: {
      id: 'squad-strikers',
      name: 'Bengaluru Strikers',
      captainId: arjun.id,
      members: {
        create: [{ userId: arjun.id }, { userId: rohan.id }],
      },
    },
  })

  const pinPalsSquad = await prisma.squad.create({
    data: {
      id: 'squad-pin-pals',
      name: 'Pin Pals',
      captainId: kiran.id,
      members: {
        create: [{ userId: kiran.id }, { userId: ananya.id }],
      },
    },
  })

  // 3. Bowling Alleys
  const strikeZone = await prisma.bowlingAlley.create({
    data: {
      id: 'alley-strike-zone',
      ownerUserId: meera.id,
      name: 'Strike Zone',
      city: 'Bengaluru',
      address: '100 Feet Road, Indiranagar, Bengaluru 560038',
      latitude: 12.978369,
      longitude: 77.640836,
      totalLanes: 12,
      baseHourlyRate: 420,
      googlePlaceId: 'ChIJ_strikezone_indiranagar',
      rating: 4.8,
      reviewCount: 126,
      photosJson: JSON.stringify(['/bowling-hero.png']),
      isPartnered: true,
      pricingRules: {
        create: [
          {
            ruleName: 'Weekday Happy Hours',
            daysOfWeekJson: JSON.stringify([1, 2, 3, 4]),
            startTime: '12:00',
            endTime: '16:00',
            discountedHourlyRate: 320,
            isActive: true,
          },
        ],
      },
      addons: {
        create: [
          {
            category: 'SHOE_RENTAL',
            name: 'Pro Bowling Shoes Rental',
            price: 60,
            metadataJson: JSON.stringify({ sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'] }),
          },
          {
            category: 'FOOD_COMBO',
            name: 'Loaded Nachos + 2 Cold Brews',
            price: 340,
            metadataJson: JSON.stringify({ serves: 2 }),
          },
          {
            category: 'FOOD_COMBO',
            name: 'Squad Pizza & Pitcher Combo',
            price: 690,
            metadataJson: JSON.stringify({ serves: 4 }),
          },
        ],
      },
    },
  })

  const gopalanArcade = await prisma.bowlingAlley.create({
    data: {
      id: 'alley-gopalan',
      ownerUserId: meera.id,
      name: 'Gopalan Arcade Lanes',
      city: 'Bengaluru',
      address: 'Mysore Road, RR Nagar, Bengaluru 560098',
      latitude: 12.937215,
      longitude: 77.525695,
      totalLanes: 10,
      baseHourlyRate: 360,
      rating: 4.6,
      reviewCount: 94,
      photosJson: JSON.stringify(['/bowling-hero.png']),
      isPartnered: true,
      pricingRules: {
        create: [
          {
            ruleName: 'Matinee Roll Deal',
            daysOfWeekJson: JSON.stringify([1, 2, 3, 4, 5]),
            startTime: '11:00',
            endTime: '15:00',
            discountedHourlyRate: 280,
            isActive: true,
          },
        ],
      },
      addons: {
        create: [
          {
            category: 'SHOE_RENTAL',
            name: 'House Bowling Shoes',
            price: 50,
            metadataJson: JSON.stringify({ sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'] }),
          },
          {
            category: 'FOOD_COMBO',
            name: 'Crispy Fries + Lime Soda',
            price: 220,
            metadataJson: JSON.stringify({ serves: 2 }),
          },
        ],
      },
    },
  })

  const amoeba = await prisma.bowlingAlley.create({
    data: {
      id: 'alley-amoeba',
      name: 'Amoeba Bowling',
      city: 'Bengaluru',
      address: '80 Feet Road, Koramangala 4th Block, Bengaluru 560034',
      latitude: 12.935192,
      longitude: 77.62448,
      totalLanes: 8,
      baseHourlyRate: 400,
      rating: 4.5,
      reviewCount: 210,
      photosJson: JSON.stringify(['/bowling-hero.png']),
      isPartnered: true,
      pricingRules: {
        create: [
          {
            ruleName: 'Midweek Afternoon Special',
            daysOfWeekJson: JSON.stringify([1, 2, 3, 4]),
            startTime: '12:00',
            endTime: '16:00',
            discountedHourlyRate: 300,
            isActive: true,
          },
        ],
      },
      addons: {
        create: [
          {
            category: 'SHOE_RENTAL',
            name: 'Standard Bowling Shoes',
            price: 60,
            metadataJson: JSON.stringify({ sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'] }),
          },
        ],
      },
    },
  })

  const playArena = await prisma.bowlingAlley.create({
    data: {
      id: 'alley-play-arena',
      name: 'Play Arena Bowl',
      city: 'Bengaluru',
      address: 'Central Jail Road, Sarjapur, Bengaluru 560035',
      latitude: 12.912118,
      longitude: 77.674591,
      totalLanes: 14,
      baseHourlyRate: 450,
      rating: 4.7,
      reviewCount: 185,
      photosJson: JSON.stringify(['/bowling-hero.png']),
      isPartnered: true,
      addons: {
        create: [
          {
            category: 'SHOE_RENTAL',
            name: 'Performance Shoes',
            price: 75,
            metadataJson: JSON.stringify({ sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'] }),
          },
        ],
      },
    },
  })

  await prisma.bowlingAlley.create({
    data: {
      id: 'alley-smaaash-mumbai',
      name: 'Smaaash Lanes',
      city: 'Mumbai',
      address: 'Kamala Mills Compound, Lower Parel, Mumbai 400013',
      latitude: 19.004416,
      longitude: 72.827652,
      totalLanes: 10,
      baseHourlyRate: 520,
      rating: 4.7,
      reviewCount: 312,
      photosJson: JSON.stringify(['/bowling-hero.png']),
      isPartnered: true,
    },
  })

  // Sample walk-in lane block for Partner Portal demo
  const todayStr = new Date().toISOString().slice(0, 10)
  await prisma.alleyLaneBlock.create({
    data: {
      alleyId: strikeZone.id,
      laneNumbersJson: JSON.stringify([11, 12]),
      blockDate: todayStr,
      startTime: '19:00',
      endTime: '21:00',
      reason: 'Corporate Walk-in Group',
    },
  })

  // 4. Sample Booking with QR Ticket & Split-Bill
  await prisma.laneBooking.create({
    data: {
      id: 'booking-demo-1',
      userId: arjun.id,
      alleyId: strikeZone.id,
      bookingDate: todayStr,
      startTime: '18:00',
      durationHours: 1,
      selectedLanesJson: JSON.stringify([3, 4]),
      playerCount: 4,
      selectedAddonsJson: JSON.stringify([
        {
          addonId: 'shoe-demo',
          name: 'Pro Bowling Shoes Rental',
          category: 'SHOE_RENTAL',
          quantity: 4,
          unitPrice: 60,
          shoeSize: 'UK 9',
        },
      ]),
      discountApplied: 100,
      totalAmount: 980,
      isSplitPayment: true,
      qrTicketCode: 'RC-SZ-88412',
      isCheckedIn: false,
      paymentStatus: 'PARTIAL',
      splitShares: {
        create: [
          {
            splitToken: 'split-arjun-001',
            payerName: 'Arjun Kumar',
            payerPhone: '9845011111',
            amountDue: 245,
            paymentLinkUrl: '/pay/split/split-arjun-001',
            status: 'PAID',
            gatewayTxnId: 'CF_UPI_99201',
          },
          {
            splitToken: 'split-rohan-002',
            payerName: 'Rohan Deshmukh',
            payerPhone: '9845033333',
            amountDue: 245,
            paymentLinkUrl: '/pay/split/split-rohan-002',
            status: 'PENDING',
          },
          {
            splitToken: 'split-kiran-003',
            payerName: 'Kiran Kulkarni',
            payerPhone: '9845022222',
            amountDue: 245,
            paymentLinkUrl: '/pay/split/split-kiran-003',
            status: 'PAID',
            gatewayTxnId: 'CF_UPI_99205',
          },
          {
            splitToken: 'split-ananya-004',
            payerName: 'Ananya Sharma',
            payerPhone: '9845044444',
            amountDue: 245,
            paymentLinkUrl: '/pay/split/split-ananya-004',
            status: 'PENDING',
          },
        ],
      },
    },
  })

  // 5. Matches (Live + Completed Venue Verified for King of Alley)
  const sampleFrames212 = [
    { firstRoll: 10 },
    { firstRoll: 9, secondRoll: 1 },
    { firstRoll: 10 },
    { firstRoll: 10 },
    { firstRoll: 8, secondRoll: 2 },
    { firstRoll: 10 },
    { firstRoll: 9, secondRoll: 0 },
    { firstRoll: 10 },
    { firstRoll: 10 },
    { firstRoll: 9, secondRoll: 1, thirdRoll: 10 },
  ]

  await prisma.match.create({
    data: {
      id: 'match-live-1',
      alleyId: gopalanArcade.id,
      creatorLat: 12.93725,
      creatorLng: 77.52571,
      isVenueVerified: true,
      isTeamMatch: true,
      scoringMode: 'FRAME_BY_FRAME',
      status: 'LIVE',
      teams: {
        create: [
          {
            id: 'mteam-1',
            squadId: strikersSquad.id,
            teamName: 'Bengaluru Strikers',
            totalScore: 186,
            isWinner: false,
            participants: {
              create: [
                {
                  matchId: 'match-live-1',
                  userId: arjun.id,
                  playerNameSnapshot: 'Arjun Kumar',
                  abbrSnapshot: 'ARJ',
                  frameDataJson: JSON.stringify(sampleFrames212),
                  finalScore: 186,
                  strikesCount: 6,
                  sparesCount: 3,
                },
              ],
            },
          },
          {
            id: 'mteam-2',
            squadId: pinPalsSquad.id,
            teamName: 'Pin Pals',
            totalScore: 174,
            isWinner: false,
            participants: {
              create: [
                {
                  matchId: 'match-live-1',
                  userId: kiran.id,
                  playerNameSnapshot: 'Kiran Kulkarni',
                  abbrSnapshot: 'KIR',
                  frameDataJson: JSON.stringify([]),
                  finalScore: 174,
                  strikesCount: 4,
                  sparesCount: 4,
                },
              ],
            },
          },
        ],
      },
    },
  })

  await prisma.match.create({
    data: {
      id: 'match-completed-verified-1',
      alleyId: strikeZone.id,
      creatorLat: 12.9784,
      creatorLng: 77.64085,
      isVenueVerified: true,
      isTeamMatch: false,
      scoringMode: 'FRAME_BY_FRAME',
      status: 'COMPLETED',
      confirmedByUserId: vikram.id,
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      participants: {
        create: [
          {
            userId: arjun.id,
            playerNameSnapshot: 'Arjun Kumar',
            abbrSnapshot: 'ARJ',
            frameDataJson: JSON.stringify(sampleFrames212),
            finalScore: 212,
            strikesCount: 7,
            sparesCount: 3,
            isTeamMvp: true,
          },
        ],
      },
    },
  })

  await prisma.match.create({
    data: {
      id: 'match-remote-1',
      alleyId: playArena.id,
      creatorLat: 12.98,
      creatorLng: 77.59,
      isVenueVerified: false,
      isTeamMatch: false,
      scoringMode: 'FINAL_TOTAL',
      status: 'COMPLETED',
      completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      participants: {
        create: [
          {
            userId: kiran.id,
            playerNameSnapshot: 'Kiran Kulkarni',
            abbrSnapshot: 'KIR',
            frameDataJson: JSON.stringify([]),
            finalScore: 208,
            strikesCount: 6,
            sparesCount: 2,
            isTeamMvp: true,
          },
        ],
      },
    },
  })

  // 6. Tournaments
  const tournament1 = await prisma.tournament.create({
    data: {
      id: 'tourney-sunday-rolloff',
      title: 'Sunday Social Roll-Off',
      alleyId: strikeZone.id,
      organizerId: vikram.id,
      assignedScorekeeperId: vikram.id,
      format: 'GROUP_STAGE',
      isCumulativeScoring: true,
      currentRound: 2,
      status: 'LIVE',
      teams: {
        create: [
          {
            id: 'tteam-1',
            squadId: strikersSquad.id,
            teamName: 'Bengaluru Strikers',
            groupName: 'Group A',
            cumulativeScore: 718,
          },
          {
            id: 'tteam-2',
            squadId: pinPalsSquad.id,
            teamName: 'Pin Pals',
            groupName: 'Group A',
            cumulativeScore: 682,
          },
          {
            id: 'tteam-3',
            teamName: 'Midnight Rollers',
            groupName: 'Group B',
            cumulativeScore: 695,
          },
          {
            id: 'tteam-4',
            teamName: 'The Spare Parts',
            groupName: 'Group B',
            cumulativeScore: 644,
          },
        ],
      },
    },
  })

  await prisma.tournamentRoundScore.createMany({
    data: [
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-1',
        roundNumber: 1,
        roundScore: 356,
        penaltyOrBonusPoints: 10,
        adjustmentReason: 'Clean sweep bonus (all players >170)',
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-1',
        roundNumber: 2,
        roundScore: 352,
        penaltyOrBonusPoints: 0,
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-2',
        roundNumber: 1,
        roundScore: 344,
        penaltyOrBonusPoints: 0,
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-2',
        roundNumber: 2,
        roundScore: 338,
        penaltyOrBonusPoints: 0,
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-3',
        roundNumber: 1,
        roundScore: 350,
        penaltyOrBonusPoints: 0,
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-3',
        roundNumber: 2,
        roundScore: 355,
        penaltyOrBonusPoints: -10,
        adjustmentReason: 'Late lane check-in penalty (-10 pts)',
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-4',
        roundNumber: 1,
        roundScore: 320,
        penaltyOrBonusPoints: 0,
      },
      {
        tournamentId: tournament1.id,
        tournamentTeamId: 'tteam-4',
        roundNumber: 2,
        roundScore: 324,
        penaltyOrBonusPoints: 0,
      },
    ],
  })

  // Awards
  await prisma.award.createMany({
    data: [
      {
        userId: arjun.id,
        alleyId: strikeZone.id,
        awardType: 'KING_OF_ALLEY_WEEKLY',
        title: 'King of Strike Zone (Weekly · 212)',
      },
      {
        userId: arjun.id,
        alleyId: strikeZone.id,
        awardType: 'KING_OF_ALLEY_MONTHLY',
        title: 'King of Indiranagar (Monthly · 212)',
      },
      {
        userId: arjun.id,
        tournamentId: tournament1.id,
        awardType: 'TOURNAMENT_WIN',
        title: 'Indiranagar Open Runner-Up',
      },
    ],
  })

  // Scorekeeper booking
  await prisma.scorekeeperBooking.create({
    data: {
      organizerId: vikram.id,
      scorekeeperId: siddharth.id,
      tournamentId: tournament1.id,
      alleyId: strikeZone.id,
      eventDate: todayStr,
      status: 'CONFIRMED',
    },
  })

  // Community Posts
  await prisma.communityPost.createMany({
    data: [
      {
        authorId: arjun.id,
        content:
          'Rolled a verified 212 at Strike Zone Indiranagar tonight! Switching to a lighter 13lb ball on frame 6 helped carry the 10-pin.',
        mediaUrlsJson: JSON.stringify([]),
        isSponsoredAd: false,
        likesCount: 28,
      },
      {
        authorId: vikram.id,
        content:
          'Need an official Scorekeeper & live Round-Robin bracket director for your corporate bowling night in Bengaluru? Book verified Rollcall organizers directly!',
        mediaUrlsJson: JSON.stringify([]),
        isSponsoredAd: true,
        likesCount: 41,
      },
      {
        authorId: ananya.id,
        content:
          'Weekday Happy Hours at Gopalan Arcade (₹280/hr) + split UPI bill with 4 friends made our Thursday night super smooth.',
        mediaUrlsJson: JSON.stringify([]),
        isSponsoredAd: false,
        likesCount: 19,
      },
    ],
  })

  console.log('Seed completed successfully.')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
