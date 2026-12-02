import { Injectable, NotFoundException } from '@nestjs/common'
import { SubscriptionPlanTier, SubscriptionStatus } from '@repo/shared-types'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfileOverview(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        playerStats: true,
        awards: {
          include: { alley: { select: { name: true } } },
          orderBy: { awardedAt: 'desc' },
        },
        squadMemberships: {
          include: {
            squad: {
              include: {
                members: {
                  include: {
                    user: {
                      select: { id: true, fullName: true, displayAbbr: true, phoneNumber: true },
                    },
                  },
                },
              },
            },
          },
        },
        subscriptions: { orderBy: { startsAt: 'desc' }, take: 3 },
        _count: { select: { followers: true, following: true } },
      },
    })

    if (!user) throw new NotFoundException('User not found.')

    const matchHistory = await this.prisma.matchParticipant.findMany({
      where: { userId },
      include: {
        match: {
          include: {
            alley: { select: { id: true, name: true, city: true } },
          },
        },
      },
      orderBy: { match: { createdAt: 'desc' } },
      take: 25,
    })

    return {
      user,
      matchHistory: matchHistory.map((item) => ({
        matchId: item.matchId,
        alleyName: item.match.alley?.name ?? 'Custom Venue',
        city: item.match.alley?.city ?? '',
        isVenueVerified: item.match.isVenueVerified,
        status: item.match.status,
        scoringMode: item.match.scoringMode,
        finalScore: item.finalScore,
        strikesCount: item.strikesCount,
        sparesCount: item.sparesCount,
        isTeamMvp: item.isTeamMvp,
        playedAt: (item.match.completedAt ?? item.match.createdAt).toISOString(),
      })),
    }
  }

  async listSquads(userId?: string) {
    return this.prisma.squad.findMany({
      where: userId
        ? {
            OR: [{ captainId: userId }, { members: { some: { userId } } }],
          }
        : undefined,
      include: {
        members: {
          include: {
            user: {
              select: { id: true, fullName: true, displayAbbr: true, phoneNumber: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async createSquad(
    captainId: string,
    input: {
      name: string
      logoUrl?: string | null
      members: { phoneNumber: string; fullName: string; displayAbbr?: string }[]
    },
  ) {
    const memberIds = new Set<string>([captainId])

    for (const member of input.members) {
      const normalized = member.phoneNumber.replace(/^\+91/, '').trim()
      let existing = await this.prisma.user.findUnique({ where: { phoneNumber: normalized } })
      if (!existing) {
        existing = await this.prisma.user.create({
          data: {
            phoneNumber: normalized,
            fullName: member.fullName,
            displayAbbr: (member.displayAbbr || member.fullName.slice(0, 3))
              .toUpperCase()
              .slice(0, 4),
            isShadowAccount: true,
            playerStats: { create: {} },
          },
        })
      }
      memberIds.add(existing.id)
    }

    return this.prisma.squad.create({
      data: {
        name: input.name,
        logoUrl: input.logoUrl ?? null,
        captainId,
        members: {
          create: Array.from(memberIds).map((userId) => ({ userId })),
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, fullName: true, displayAbbr: true, phoneNumber: true },
            },
          },
        },
      },
    })
  }

  async toggleFollow(followerId: string, followingId: string) {
    if (followerId === followingId) return { following: false }
    const existing = await this.prisma.userFollow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
    })
    if (existing) {
      await this.prisma.userFollow.delete({
        where: { followerId_followingId: { followerId, followingId } },
      })
      return { following: false }
    }
    await this.prisma.userFollow.create({ data: { followerId, followingId } })
    return { following: true }
  }

  async subscribePlus(userId: string, planTier: string) {
    const amountPaid = planTier === SubscriptionPlanTier.INTRO_3M_100 ? 100 : 200
    const endsAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

    const [subscription, user] = await this.prisma.$transaction([
      this.prisma.subscription.create({
        data: {
          userId,
          planTier,
          amountPaid,
          endsAt,
          status: SubscriptionStatus.ACTIVE,
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: {
          isPlusMember: true,
          plusExpiryDate: endsAt,
        },
      }),
    ])

    return { subscription, user }
  }
}
