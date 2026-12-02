import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { calculateBookingQuote } from '@repo/bowling-engine'
import { PaymentStatus, SplitShareStatus } from '@repo/shared-types'
import { randomBytes } from 'node:crypto'
import { LaneLockService } from '../../common/utils/lane-lock.service'
import { PrismaService } from '../../prisma/prisma.service'
import { PaymentsService } from '../payments/payments.service'

function toMinutes(time: string): number {
  const [hh, mm] = time.split(':').map((p) => Number.parseInt(p, 10))
  return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0)
}

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly laneLockService: LaneLockService,
    private readonly paymentsService: PaymentsService,
  ) {}

  async getLaneAvailability(alleyId: string, bookingDate: string, startTime: string, durationHours = 1) {
    const alley = await this.prisma.bowlingAlley.findUnique({ where: { id: alleyId } })
    if (!alley) throw new NotFoundException('Bowling alley not found.')

    const slotStart = toMinutes(startTime)
    const slotEnd = slotStart + durationHours * 60

    const [bookings, blocks] = await Promise.all([
      this.prisma.laneBooking.findMany({
        where: {
          alleyId,
          bookingDate,
          paymentStatus: { not: PaymentStatus.REFUNDED },
        },
      }),
      this.prisma.alleyLaneBlock.findMany({
        where: { alleyId, blockDate: bookingDate },
      }),
    ])

    const occupied = new Set<number>()

    for (const b of bookings) {
      const bStart = toMinutes(b.startTime)
      const bEnd = bStart + b.durationHours * 60
      if (overlaps(slotStart, slotEnd, bStart, bEnd)) {
        const lanes = JSON.parse(b.selectedLanesJson) as number[]
        lanes.forEach((l) => occupied.add(l))
      }
    }

    for (const blk of blocks) {
      const blkStart = toMinutes(blk.startTime)
      const blkEnd = toMinutes(blk.endTime)
      if (overlaps(slotStart, slotEnd, blkStart, blkEnd)) {
        const lanes = JSON.parse(blk.laneNumbersJson) as number[]
        lanes.forEach((l) => occupied.add(l))
      }
    }

    const lockedLanes = this.laneLockService.getActiveLockedLanes(alleyId, bookingDate, startTime)
    lockedLanes.forEach((l) => occupied.add(l))

    return {
      alleyId,
      totalLanes: alley.totalLanes,
      unavailableLanes: Array.from(occupied).sort((a, b) => a - b),
      lockedLanes,
    }
  }

  async createLaneBooking(
    userId: string,
    input: {
      alleyId: string
      bookingDate: string
      startTime: string
      durationHours: number
      selectedLanes: number[]
      playerCount: number
      selectedAddons: { addonId: string; quantity: number; shoeSize?: string }[]
      isSplitPayment: boolean
    },
  ) {
    const alley = await this.prisma.bowlingAlley.findUnique({
      where: { id: input.alleyId },
      include: { pricingRules: true, addons: true },
    })
    if (!alley) throw new NotFoundException('Bowling alley not found.')

    for (const lane of input.selectedLanes) {
      if (lane > alley.totalLanes) {
        throw new BadRequestException(`Lane ${lane} does not exist at ${alley.name}.`)
      }
    }

    // 5-minute distributed lane lock check
    const lock = this.laneLockService.acquireLanes(
      input.alleyId,
      input.bookingDate,
      input.startTime,
      input.selectedLanes,
      userId,
    )
    if (!lock.acquired) {
      throw new ConflictException(
        `Lanes ${lock.conflictedLanes.join(', ')} are temporarily locked by another bowler.`,
      )
    }

    try {
      const availability = await this.getLaneAvailability(
        input.alleyId,
        input.bookingDate,
        input.startTime,
        input.durationHours,
      )
      // Exclude our own lock just acquired
      const bookedOrBlocked = availability.unavailableLanes.filter(
        (l) => !availability.lockedLanes.includes(l) && input.selectedLanes.includes(l),
      )
      if (bookedOrBlocked.length > 0) {
        throw new ConflictException(`Lanes ${bookedOrBlocked.join(', ')} are already booked or blocked.`)
      }

      const previousBookingsCount = await this.prisma.laneBooking.count({
        where: { userId, paymentStatus: { in: [PaymentStatus.PAID, PaymentStatus.PARTIAL] } },
      })
      const isFirstTimeUser = previousBookingsCount === 0

      const resolvedAddons = input.selectedAddons.map((sel) => {
        const addon = alley.addons.find((a) => a.id === sel.addonId)
        if (!addon) throw new BadRequestException(`Addon ${sel.addonId} not found at this alley.`)
        return {
          addonId: addon.id,
          name: addon.name,
          category: addon.category,
          quantity: sel.quantity,
          unitPrice: addon.price,
          shoeSize: sel.shoeSize,
        }
      })

      const quote = calculateBookingQuote({
        baseHourlyRate: alley.baseHourlyRate,
        bookingDate: input.bookingDate,
        startTime: input.startTime,
        durationHours: input.durationHours,
        laneCount: input.selectedLanes.length,
        playerCount: input.playerCount,
        isFirstTimeUser,
        pricingRules: alley.pricingRules.map((r) => ({
          ruleName: r.ruleName,
          daysOfWeek: JSON.parse(r.daysOfWeekJson) as number[],
          startTime: r.startTime,
          endTime: r.endTime,
          discountedHourlyRate: r.discountedHourlyRate,
          isActive: r.isActive,
        })),
        addons: resolvedAddons.map((a) => ({ unitPrice: a.unitPrice, quantity: a.quantity })),
      })

      const qrTicketCode = `RC-${alley.name.slice(0, 2).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`

      const booking = await this.prisma.laneBooking.create({
        data: {
          userId,
          alleyId: alley.id,
          bookingDate: input.bookingDate,
          startTime: input.startTime,
          durationHours: input.durationHours,
          selectedLanesJson: JSON.stringify(input.selectedLanes),
          playerCount: input.playerCount,
          selectedAddonsJson: JSON.stringify(resolvedAddons),
          discountApplied: quote.firstTimeDiscount,
          totalAmount: quote.totalAmount,
          isSplitPayment: input.isSplitPayment,
          qrTicketCode,
          paymentStatus: input.isSplitPayment ? PaymentStatus.PENDING : PaymentStatus.PAID,
        },
        include: {
          alley: { select: { name: true, city: true, address: true } },
          splitShares: true,
        },
      })

      return {
        booking: this.serializeBooking(booking),
        quote,
      }
    } finally {
      this.laneLockService.releaseLanes(
        input.alleyId,
        input.bookingDate,
        input.startTime,
        input.selectedLanes,
      )
    }
  }

  async createSplitLinks(
    bookingId: string,
    participants: { payerName: string; payerPhone: string }[],
  ) {
    const booking = await this.prisma.laneBooking.findUnique({
      where: { id: bookingId },
      include: { splitShares: true },
    })
    if (!booking) throw new NotFoundException('Booking not found.')

    await this.prisma.bookingSplitShare.deleteMany({ where: { bookingId } })

    const shareAmount = Math.round((booking.totalAmount / participants.length) * 100) / 100
    const provider = this.paymentsService.getActiveProvider()

    const createdShares = []
    for (let i = 0; i < participants.length; i += 1) {
      const p = participants[i]
      const splitToken = `split-${randomBytes(5).toString('hex')}`
      const amountDue =
        i === participants.length - 1
          ? Math.round((booking.totalAmount - shareAmount * (participants.length - 1)) * 100) / 100
          : shareAmount

      const link = await provider.createSplitPaymentLink({
        bookingId,
        splitToken,
        payerName: p.payerName,
        payerPhone: p.payerPhone,
        amountDue,
      })

      const share = await this.prisma.bookingSplitShare.create({
        data: {
          bookingId,
          splitToken,
          payerName: p.payerName,
          payerPhone: p.payerPhone.replace(/^\+91/, '').trim(),
          amountDue,
          paymentLinkUrl: link.paymentLinkUrl,
          status: SplitShareStatus.PENDING,
        },
      })
      createdShares.push(share)
    }

    await this.prisma.laneBooking.update({
      where: { id: bookingId },
      data: { isSplitPayment: true, paymentStatus: PaymentStatus.PENDING },
    })

    return createdShares
  }

  async getSplitShareByToken(splitToken: string) {
    const share = await this.prisma.bookingSplitShare.findUnique({
      where: { splitToken },
      include: {
        booking: {
          include: {
            alley: { select: { name: true, city: true, address: true } },
            splitShares: true,
          },
        },
      },
    })
    if (!share) throw new NotFoundException('Split payment link not found.')
    return share
  }

  async paySplitShare(splitToken: string, preferredProvider?: 'CASHFREE' | 'RAZORPAY') {
    const share = await this.prisma.bookingSplitShare.findUnique({
      where: { splitToken },
      include: { booking: true },
    })
    if (!share) throw new NotFoundException('Split payment link not found.')

    if (share.status === SplitShareStatus.PAID) {
      return { share, bookingPaymentStatus: share.booking.paymentStatus }
    }

    const provider = this.paymentsService.getActiveProvider(preferredProvider)
    const capture = await provider.captureUpiPayment(share.splitToken, share.amountDue)

    const updatedShare = await this.prisma.bookingSplitShare.update({
      where: { id: share.id },
      data: {
        status: SplitShareStatus.PAID,
        gatewayTxnId: capture.gatewayTxnId,
      },
    })

    const allShares = await this.prisma.bookingSplitShare.findMany({
      where: { bookingId: share.bookingId },
    })
    const allPaid = allShares.every((s) => s.status === SplitShareStatus.PAID)
    const anyPaid = allShares.some((s) => s.status === SplitShareStatus.PAID)
    const nextStatus = allPaid
      ? PaymentStatus.PAID
      : anyPaid
        ? PaymentStatus.PARTIAL
        : PaymentStatus.PENDING

    await this.prisma.laneBooking.update({
      where: { id: share.bookingId },
      data: { paymentStatus: nextStatus },
    })

    return { share: updatedShare, bookingPaymentStatus: nextStatus }
  }

  async listUserBookings(userId: string) {
    const bookings = await this.prisma.laneBooking.findMany({
      where: { userId },
      include: {
        alley: { select: { name: true, city: true, address: true } },
        splitShares: true,
      },
      orderBy: { createdAt: 'desc' },
    })
    return bookings.map((b) => this.serializeBooking(b))
  }

  private serializeBooking(booking: {
    id: string
    userId: string
    alleyId: string
    bookingDate: string
    startTime: string
    durationHours: number
    selectedLanesJson: string
    playerCount: number
    selectedAddonsJson: string
    discountApplied: number
    totalAmount: number
    isSplitPayment: boolean
    qrTicketCode: string
    isCheckedIn: boolean
    paymentStatus: string
    createdAt: Date
    alley?: { name: string; city: string; address: string }
    splitShares?: unknown[]
  }) {
    return {
      ...booking,
      alleyName: booking.alley?.name,
      selectedLanes: JSON.parse(booking.selectedLanesJson) as number[],
      selectedAddons: JSON.parse(booking.selectedAddonsJson),
      createdAt: booking.createdAt.toISOString(),
    }
  }
}
