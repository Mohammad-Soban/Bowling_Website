import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common'
import {
  evaluateMatchMvpAndWinners,
  isVenueVerified,
  summarizeGameFrames,
  validateQuickScore,
  type Frame,
} from '@repo/bowling-engine'
import { AwardType, MatchStatus, ScoringMode } from '@repo/shared-types'
import { PrismaService } from '../../prisma/prisma.service'
import { ConfirmationGateway } from '../../websockets/confirmation.gateway'
import { LiveScoreGateway } from '../../websockets/live-score.gateway'
import { LeaderboardWorker } from '../../workers/leaderboard.worker'
import { MediaService } from '../media/media.service'

@Injectable()
export class MatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveScoreGateway: LiveScoreGateway,
    private readonly confirmationGateway: ConfirmationGateway,
    private readonly leaderboardWorker: LeaderboardWorker,
    private readonly mediaService: MediaService,
  ) {}

  async listMatches(status?: string) {
    const matches = await this.prisma.match.findMany({
      where: status ? { status } : undefined,
      include: {
        alley: { select: { id: true, name: true, city: true } },
        teams: { include: { participants: true } },
        participants: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    })

    return matches.map((m) => this.serializeMatch(m))
  }

  async getMatchById(id: string) {
    const match = await this.prisma.match.findUnique({
      where: { id },
      include: {
        alley: { select: { id: true, name: true, city: true, latitude: true, longitude: true } },
        teams: { include: { participants: true } },
        participants: true,
      },
    })
    if (!match) throw new NotFoundException('Match not found.')
    return this.serializeMatch(match)
  }

  async createMatch(input: {
    alleyId?: string | null
    tournamentId?: string | null
    roundNumber?: number | null
    creatorLat?: number | null
    creatorLng?: number | null
    isTeamMatch: boolean
    scoringMode: string
    teams: { squadId?: string | null; teamName: string }[]
    players: {
      userId?: string
      phoneNumber?: string
      fullName: string
      abbr: string
      teamIndex?: number
    }[]
  }) {
    let venueVerified = false
    if (input.alleyId && input.creatorLat != null && input.creatorLng != null) {
      const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: input.alleyId } })
      if (alley) {
        venueVerified = isVenueVerified(
          { latitude: input.creatorLat, longitude: input.creatorLng },
          { latitude: alley.latitude, longitude: alley.longitude },
        )
      }
    }

    // Resolve registered or shadow accounts for every player
    const resolvedPlayers = []
    for (const p of input.players) {
      let userId = p.userId
      if (!userId && p.phoneNumber) {
        const normalized = p.phoneNumber.replace(/^\+91/, '').trim()
        let user = await this.prisma.user.findUnique({ where: { phoneNumber: normalized } })
        if (!user) {
          user = await this.prisma.user.create({
            data: {
              phoneNumber: normalized,
              fullName: p.fullName,
              displayAbbr: p.abbr,
              isShadowAccount: true,
              playerStats: { create: {} },
            },
          })
        }
        userId = user.id
      }

      if (!userId) {
        const syntheticPhone = `shadow-${Date.now()}-${Math.floor(Math.random() * 10000)}`
        const user = await this.prisma.user.create({
          data: {
            phoneNumber: syntheticPhone,
            fullName: p.fullName,
            displayAbbr: p.abbr,
            isShadowAccount: true,
            playerStats: { create: {} },
          },
        })
        userId = user.id
      }

      resolvedPlayers.push({ ...p, userId })
    }

    const match = await this.prisma.match.create({
      data: {
        alleyId: input.alleyId ?? null,
        tournamentId: input.tournamentId ?? null,
        roundNumber: input.roundNumber ?? null,
        creatorLat: input.creatorLat ?? null,
        creatorLng: input.creatorLng ?? null,
        isVenueVerified: venueVerified,
        isTeamMatch: input.isTeamMatch,
        scoringMode: input.scoringMode,
        status: MatchStatus.LIVE,
      },
    })

    const createdTeams = []
    if (input.isTeamMatch && input.teams.length > 0) {
      for (const team of input.teams) {
        const t = await this.prisma.matchTeam.create({
          data: {
            matchId: match.id,
            squadId: team.squadId ?? null,
            teamName: team.teamName,
          },
        })
        createdTeams.push(t)
      }
    }

    for (const p of resolvedPlayers) {
      const team =
        input.isTeamMatch && createdTeams.length > 0
          ? createdTeams[p.teamIndex ?? 0] ?? createdTeams[0]
          : null
      await this.prisma.matchParticipant.create({
        data: {
          matchId: match.id,
          matchTeamId: team?.id ?? null,
          userId: p.userId,
          playerNameSnapshot: p.fullName,
          abbrSnapshot: p.abbr,
          frameDataJson: '[]',
        },
      })
    }

    const full = await this.getMatchById(match.id)
    this.liveScoreGateway.broadcastMatchUpdated(match.id, full)
    return full
  }

  async updateMatchScores(
    matchId: string,
    input: {
      participants: {
        participantId: string
        frameData?: Frame[]
        finalScore?: number
        strikesCount?: number
        sparesCount?: number
      }[]
      offlineScreenImageUrl?: string | null
      submitForConfirmation: boolean
    },
  ) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: { participants: true, teams: true },
    })
    if (!match) throw new NotFoundException('Match not found.')
    if (match.status === MatchStatus.COMPLETED) {
      throw new BadRequestException('Completed match scores are locked.')
    }

    for (const update of input.participants) {
      const existing = match.participants.find((p) => p.id === update.participantId)
      if (!existing) {
        throw new BadRequestException(`Participant ${update.participantId} not in match.`)
      }

      let finalScore = update.finalScore ?? existing.finalScore
      let strikesCount = update.strikesCount ?? existing.strikesCount
      let sparesCount = update.sparesCount ?? existing.sparesCount
      let frameDataJson = existing.frameDataJson

      if (match.scoringMode === ScoringMode.FRAME_BY_FRAME && update.frameData) {
        try {
          const summary = summarizeGameFrames(update.frameData)
          finalScore = summary.totalScore
          strikesCount = summary.strikesCount
          sparesCount = summary.sparesCount
          frameDataJson = JSON.stringify(update.frameData)
        } catch (err) {
          throw new BadRequestException(err instanceof Error ? err.message : 'Invalid frame data.')
        }
      } else {
        try {
          validateQuickScore({ totalScore: finalScore, strikes: strikesCount })
        } catch (err) {
          throw new BadRequestException(err instanceof Error ? err.message : 'Invalid quick score.')
        }
      }

      await this.prisma.matchParticipant.update({
        where: { id: existing.id },
        data: {
          frameDataJson,
          finalScore,
          strikesCount,
          sparesCount,
        },
      })
    }

    // Recompute team totals and MVP flags
    const refreshedParticipants = await this.prisma.matchParticipant.findMany({
      where: { matchId },
    })
    const evalResult = evaluateMatchMvpAndWinners(
      refreshedParticipants.map((p) => ({
        participantId: p.id,
        teamId: p.matchTeamId,
        finalScore: p.finalScore,
        strikesCount: p.strikesCount,
      })),
    )

    for (const team of match.teams) {
      await this.prisma.matchTeam.update({
        where: { id: team.id },
        data: {
          totalScore: evalResult.teamTotals[team.id] ?? 0,
          isWinner: evalResult.winningTeamIds.includes(team.id),
        },
      })
    }

    for (const p of refreshedParticipants) {
      await this.prisma.matchParticipant.update({
        where: { id: p.id },
        data: { isTeamMvp: evalResult.mvpParticipantIds.includes(p.id) },
      })
    }

    const nextStatus = input.submitForConfirmation
      ? MatchStatus.PENDING_CONFIRMATION
      : MatchStatus.LIVE

    await this.prisma.match.update({
      where: { id: matchId },
      data: {
        status: nextStatus,
        ...(input.offlineScreenImageUrl !== undefined
          ? { offlineScreenImageUrl: input.offlineScreenImageUrl }
          : {}),
      },
    })

    const full = await this.getMatchById(matchId)
    this.liveScoreGateway.broadcastMatchUpdated(matchId, full)
    if (input.submitForConfirmation) {
      this.confirmationGateway.emitConfirmationPrompt(matchId, {
        matchId,
        otpHint: process.env.NODE_ENV !== 'production' ? '123456' : undefined,
      })
    }

    return full
  }

  async confirmFinalScore(
    matchId: string,
    confirmerUserId: string,
    input: { otp?: string; confirmInApp: boolean },
  ) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: { participants: true },
    })
    if (!match) throw new NotFoundException('Match not found.')

    if (!input.confirmInApp && input.otp !== '123456') {
      throw new UnauthorizedException('Invalid opponent captain confirmation OTP.')
    }

    const completedAt = new Date()
    await this.prisma.match.update({
      where: { id: matchId },
      data: {
        status: MatchStatus.COMPLETED,
        confirmedByUserId: confirmerUserId,
        completedAt,
      },
    })

    // Commit lifetime stats only once confirmed (anti-cheating engine rule)
    if (match.status !== MatchStatus.COMPLETED) {
      for (const p of match.participants) {
        const stats = await this.prisma.playerStats.findUnique({ where: { userId: p.userId } })
        if (!stats) {
          await this.prisma.playerStats.create({
            data: {
              userId: p.userId,
              totalGames: 1,
              verifiedGames: match.isVenueVerified ? 1 : 0,
              totalPins: p.finalScore,
              highScore: p.finalScore,
              verifiedHighScore: match.isVenueVerified ? p.finalScore : 0,
              totalStrikes: p.strikesCount,
              totalSpares: p.sparesCount,
              averageScore: p.finalScore,
            },
          })
        } else {
          const nextGames = stats.totalGames + 1
          const nextPins = stats.totalPins + p.finalScore
          await this.prisma.playerStats.update({
            where: { userId: p.userId },
            data: {
              totalGames: nextGames,
              verifiedGames: stats.verifiedGames + (match.isVenueVerified ? 1 : 0),
              totalPins: nextPins,
              highScore: Math.max(stats.highScore, p.finalScore),
              verifiedHighScore: match.isVenueVerified
                ? Math.max(stats.verifiedHighScore, p.finalScore)
                : stats.verifiedHighScore,
              totalStrikes: stats.totalStrikes + p.strikesCount,
              totalSpares: stats.totalSpares + p.sparesCount,
              averageScore: Math.round((nextPins / nextGames) * 100) / 100,
            },
          })
        }

        if (p.finalScore === 300 && match.isVenueVerified) {
          await this.prisma.award.create({
            data: {
              userId: p.userId,
              alleyId: match.alleyId,
              awardType: AwardType.CLUB_300,
              title: '300 Perfect Game Club',
            },
          })
        }
      }

      if (match.alleyId && match.isVenueVerified) {
        await this.leaderboardWorker.recalculateForAlley(match.alleyId)
      }
    }

    const full = await this.getMatchById(matchId)
    this.confirmationGateway.emitMatchConfirmed(matchId, full)
    this.liveScoreGateway.broadcastMatchUpdated(matchId, full)
    return full
  }

  async generateStoryCard(matchId: string, participantId?: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: {
        alley: { select: { name: true } },
        participants: { orderBy: { finalScore: 'desc' } },
      },
    })
    if (!match) throw new NotFoundException('Match not found.')

    const target =
      (participantId
        ? match.participants.find((p) => p.id === participantId)
        : match.participants[0]) ?? match.participants[0]

    if (!target) throw new BadRequestException('No participants in this match.')

    const svg = this.mediaService.generateStoryCardSvg({
      matchId: match.id,
      playerName: target.playerNameSnapshot,
      playerAbbr: target.abbrSnapshot,
      score: target.finalScore,
      strikesCount: target.strikesCount,
      sparesCount: target.sparesCount,
      alleyName: match.alley?.name ?? 'Rollcall Alley',
      isVenueVerified: match.isVenueVerified,
      completedAt: (match.completedAt ?? match.createdAt).toISOString(),
    })

    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
    await this.prisma.match.update({
      where: { id: matchId },
      data: { storyCardUrl: `/api/v1/matches/${matchId}/story-card` },
    })

    return { svg, dataUrl, participant: target }
  }

  private serializeMatch(m: {
    id: string
    tournamentId: string | null
    roundNumber: number | null
    alleyId: string | null
    creatorLat: number | null
    creatorLng: number | null
    isVenueVerified: boolean
    isTeamMatch: boolean
    scoringMode: string
    status: string
    confirmedByUserId: string | null
    offlineScreenImageUrl: string | null
    storyCardUrl: string | null
    completedAt: Date | null
    createdAt: Date
    alley?: { id: string; name: string; city: string } | null
    teams: Array<{
      id: string
      matchId: string
      squadId: string | null
      teamName: string
      totalScore: number
      isWinner: boolean
      participants?: Array<{
        id: string
        matchId: string
        matchTeamId: string | null
        userId: string
        playerNameSnapshot: string
        abbrSnapshot: string
        frameDataJson: string
        finalScore: number
        strikesCount: number
        sparesCount: number
        isTeamMvp: boolean
      }>
    }>
    participants: Array<{
      id: string
      matchId: string
      matchTeamId: string | null
      userId: string
      playerNameSnapshot: string
      abbrSnapshot: string
      frameDataJson: string
      finalScore: number
      strikesCount: number
      sparesCount: number
      isTeamMvp: boolean
    }>
  }) {
    const parseParticipant = (p: (typeof m.participants)[number]) => ({
      ...p,
      frameData: JSON.parse(p.frameDataJson),
    })

    return {
      ...m,
      alleyName: m.alley?.name ?? null,
      completedAt: m.completedAt ? m.completedAt.toISOString() : null,
      createdAt: m.createdAt.toISOString(),
      teams: m.teams.map((t) => ({
        ...t,
        participants: (t.participants ?? []).map(parseParticipant),
      })),
      participants: m.participants.map(parseParticipant),
    }
  }
}
