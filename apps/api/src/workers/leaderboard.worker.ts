import { Injectable } from '@nestjs/common'
import { AwardType } from '@repo/shared-types'
import { PrismaService } from '../prisma/prisma.service'
import { LiveScoreGateway } from '../websockets/live-score.gateway'

@Injectable()
export class LeaderboardWorker {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveScoreGateway: LiveScoreGateway,
  ) {}

  async getKingOfAlley(alleyId: string) {
    const now = Date.now()
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000)

    const [weeklyMatchParticipants, monthlyMatchParticipants] = await Promise.all([
      this.prisma.matchParticipant.findMany({
        where: {
          match: {
            alleyId,
            isVenueVerified: true,
            status: 'COMPLETED',
            completedAt: { gte: weekAgo },
          },
        },
        include: { user: true, match: true },
        orderBy: [{ finalScore: 'desc' }, { strikesCount: 'desc' }],
        take: 5,
      }),
      this.prisma.matchParticipant.findMany({
        where: {
          match: {
            alleyId,
            isVenueVerified: true,
            status: 'COMPLETED',
            completedAt: { gte: monthAgo },
          },
        },
        include: { user: true, match: true },
        orderBy: [{ finalScore: 'desc' }, { strikesCount: 'desc' }],
        take: 5,
      }),
    ])

    const mapEntry = (
      p: (typeof weeklyMatchParticipants)[number] | undefined,
      period: 'WEEKLY' | 'MONTHLY',
    ) =>
      p
        ? {
            userId: p.userId,
            fullName: p.playerNameSnapshot,
            displayAbbr: p.abbrSnapshot,
            score: p.finalScore,
            strikesCount: p.strikesCount,
            completedAt: (p.match.completedAt ?? p.match.createdAt).toISOString(),
            period,
          }
        : null

    return {
      weekly: mapEntry(weeklyMatchParticipants[0], 'WEEKLY'),
      monthly: mapEntry(monthlyMatchParticipants[0], 'MONTHLY'),
      weeklyTop5: weeklyMatchParticipants.map((p) => mapEntry(p, 'WEEKLY')),
      monthlyTop5: monthlyMatchParticipants.map((p) => mapEntry(p, 'MONTHLY')),
    }
  }

  async recalculateForAlley(alleyId: string): Promise<void> {
    const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: alleyId } })
    if (!alley) return

    const king = await this.getKingOfAlley(alleyId)

    if (king.weekly) {
      const existingWeekly = await this.prisma.award.findFirst({
        where: {
          alleyId,
          awardType: AwardType.KING_OF_ALLEY_WEEKLY,
          userId: king.weekly.userId,
        },
      })
      if (!existingWeekly) {
        await this.prisma.award.create({
          data: {
            userId: king.weekly.userId,
            alleyId,
            awardType: AwardType.KING_OF_ALLEY_WEEKLY,
            title: `King of ${alley.name} (Weekly · ${king.weekly.score})`,
          },
        })
      }
    }

    if (king.monthly) {
      const existingMonthly = await this.prisma.award.findFirst({
        where: {
          alleyId,
          awardType: AwardType.KING_OF_ALLEY_MONTHLY,
          userId: king.monthly.userId,
        },
      })
      if (!existingMonthly) {
        await this.prisma.award.create({
          data: {
            userId: king.monthly.userId,
            alleyId,
            awardType: AwardType.KING_OF_ALLEY_MONTHLY,
            title: `King of ${alley.name} (Monthly · ${king.monthly.score})`,
          },
        })
      }
    }

    this.liveScoreGateway.broadcastKingOfAlley(alleyId, king)
  }
}
