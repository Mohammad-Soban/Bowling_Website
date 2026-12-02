import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { LeaderboardWorker } from '../../workers/leaderboard.worker'

@Injectable()
export class AlleysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly leaderboardWorker: LeaderboardWorker,
  ) {}

  async listAlleys(city?: string, search?: string) {
    const alleys = await this.prisma.bowlingAlley.findMany({
      where: {
        isPartnered: true,
        ...(city && city !== 'All Cities' ? { city } : {}),
        ...(search
          ? {
              OR: [{ name: { contains: search } }, { address: { contains: search } }],
            }
          : {}),
      },
      include: {
        pricingRules: { where: { isActive: true } },
        addons: true,
      },
      orderBy: [{ rating: 'desc' }, { name: 'asc' }],
    })

    const enriched = await Promise.all(
      alleys.map(async (alley) => {
        const king = await this.leaderboardWorker.getKingOfAlley(alley.id)
        return {
          ...alley,
          photos: JSON.parse(alley.photosJson) as string[],
          pricingRules: alley.pricingRules.map((rule) => ({
            ...rule,
            daysOfWeek: JSON.parse(rule.daysOfWeekJson) as number[],
          })),
          addons: alley.addons.map((addon) => ({
            ...addon,
            metadata: JSON.parse(addon.metadataJson) as Record<string, unknown>,
          })),
          kingOfAlleyWeekly: king.weekly,
          kingOfAlleyMonthly: king.monthly,
        }
      }),
    )

    return enriched
  }

  async getAlleyById(id: string) {
    const alley = await this.prisma.bowlingAlley.findUnique({
      where: { id },
      include: {
        pricingRules: true,
        addons: true,
      },
    })
    if (!alley) throw new NotFoundException('Bowling alley not found.')

    const king = await this.leaderboardWorker.getKingOfAlley(alley.id)
    return {
      ...alley,
      photos: JSON.parse(alley.photosJson) as string[],
      pricingRules: alley.pricingRules.map((rule) => ({
        ...rule,
        daysOfWeek: JSON.parse(rule.daysOfWeekJson) as number[],
      })),
      addons: alley.addons.map((addon) => ({
        ...addon,
        metadata: JSON.parse(addon.metadataJson) as Record<string, unknown>,
      })),
      kingOfAlleyWeekly: king.weekly,
      kingOfAlleyMonthly: king.monthly,
    }
  }

  async getKingOfAlley(alleyId: string) {
    const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: alleyId } })
    if (!alley) throw new NotFoundException('Bowling alley not found.')
    return {
      alley: { id: alley.id, name: alley.name, city: alley.city },
      ...(await this.leaderboardWorker.getKingOfAlley(alleyId)),
    }
  }

  async createPartnerLead(input: {
    alleyName: string
    city: string
    laneCount: number
    contactName: string
    contactPhone: string
    contactEmail?: string
  }) {
    return this.prisma.partnerLead.create({
      data: {
        alleyName: input.alleyName,
        city: input.city,
        laneCount: input.laneCount,
        contactName: input.contactName,
        contactPhone: input.contactPhone.replace(/^\+91/, '').trim(),
        contactEmail: input.contactEmail || null,
      },
    })
  }
}
