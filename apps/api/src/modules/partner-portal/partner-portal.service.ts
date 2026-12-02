import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class PartnerPortalService {
  constructor(private readonly prisma: PrismaService) {}

  async getPartnerOverview(ownerUserId: string) {
    let alleys = await this.prisma.bowlingAlley.findMany({
      where: { ownerUserId },
      include: {
        pricingRules: true,
        laneBlocks: true,
        bookings: {
          include: { user: { select: { fullName: true, phoneNumber: true } } },
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    })

    // Fallback to Strike Zone if current demo user doesn't own a specific alley
    if (alleys.length === 0) {
      alleys = await this.prisma.bowlingAlley.findMany({
        where: { id: 'alley-strike-zone' },
        include: {
          pricingRules: true,
          laneBlocks: true,
          bookings: {
            include: { user: { select: { fullName: true, phoneNumber: true } } },
            orderBy: { createdAt: 'desc' },
            take: 25,
          },
        },
      })
    }

    const formatted = alleys.map((alley) => {
      const grossRevenue = alley.bookings
        .filter((b) => b.paymentStatus === 'PAID' || b.paymentStatus === 'PARTIAL')
        .reduce((sum, b) => sum + b.totalAmount, 0)
      const platformFee = Math.round(grossRevenue * 0.08 * 100) / 100
      const netPayout = Math.round((grossRevenue - platformFee) * 100) / 100

      return {
        ...alley,
        pricingRules: alley.pricingRules.map((r) => ({
          ...r,
          daysOfWeek: JSON.parse(r.daysOfWeekJson) as number[],
        })),
        laneBlocks: alley.laneBlocks.map((b) => ({
          ...b,
          laneNumbers: JSON.parse(b.laneNumbersJson) as number[],
        })),
        bookings: alley.bookings.map((b) => ({
          ...b,
          selectedLanes: JSON.parse(b.selectedLanesJson) as number[],
          createdAt: b.createdAt.toISOString(),
        })),
        payoutSummary: {
          grossRevenue,
          platformFee,
          netPayout,
          totalBookings: alley.bookings.length,
          checkedInCount: alley.bookings.filter((b) => b.isCheckedIn).length,
        },
      }
    })

    return formatted
  }

  async verifyBookingQr(qrTicketCode: string) {
    const booking = await this.prisma.laneBooking.findUnique({
      where: { qrTicketCode: qrTicketCode.trim().toUpperCase() },
      include: {
        alley: { select: { id: true, name: true } },
        user: { select: { fullName: true, phoneNumber: true } },
      },
    })

    if (!booking) throw new NotFoundException('Invalid QR ticket code.')

    const updated = await this.prisma.laneBooking.update({
      where: { id: booking.id },
      data: { isCheckedIn: true },
      include: {
        alley: { select: { id: true, name: true } },
        user: { select: { fullName: true, phoneNumber: true } },
      },
    })

    return {
      ...updated,
      selectedLanes: JSON.parse(updated.selectedLanesJson) as number[],
      verifiedAt: new Date().toISOString(),
    }
  }

  async blockLanes(
    alleyId: string,
    input: {
      laneNumbers: number[]
      blockDate: string
      startTime: string
      endTime: string
      reason: string
    },
  ) {
    const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: alleyId } })
    if (!alley) throw new NotFoundException('Bowling alley not found.')

    const block = await this.prisma.alleyLaneBlock.create({
      data: {
        alleyId,
        laneNumbersJson: JSON.stringify(input.laneNumbers),
        blockDate: input.blockDate,
        startTime: input.startTime,
        endTime: input.endTime,
        reason: input.reason,
      },
    })

    return {
      ...block,
      laneNumbers: input.laneNumbers,
    }
  }

  async createPricingRule(
    alleyId: string,
    input: {
      ruleName: string
      daysOfWeek: number[]
      startTime: string
      endTime: string
      discountedHourlyRate: number
      isActive: boolean
    },
  ) {
    const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: alleyId } })
    if (!alley) throw new NotFoundException('Bowling alley not found.')

    const rule = await this.prisma.alleyPricingRule.create({
      data: {
        alleyId,
        ruleName: input.ruleName,
        daysOfWeekJson: JSON.stringify(input.daysOfWeek),
        startTime: input.startTime,
        endTime: input.endTime,
        discountedHourlyRate: input.discountedHourlyRate,
        isActive: input.isActive,
      },
    })

    return {
      ...rule,
      daysOfWeek: input.daysOfWeek,
    }
  }
}
