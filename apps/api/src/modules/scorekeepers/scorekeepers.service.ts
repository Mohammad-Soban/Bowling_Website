import { Injectable, NotFoundException } from '@nestjs/common'
import { ScorekeeperBookingStatus } from '@repo/shared-types'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class ScorekeepersService {
  constructor(private readonly prisma: PrismaService) {}

  async listScorekeepers() {
    const profiles = await this.prisma.scorekeeperProfile.findMany({
      include: {
        user: { select: { id: true, fullName: true, displayAbbr: true, phoneNumber: true } },
      },
      orderBy: [{ averageRating: 'desc' }, { totalReviews: 'desc' }],
    })

    const recentReviews = await this.prisma.scorekeeperBooking.findMany({
      where: { ratingGiven: { not: null } },
      include: {
        organizer: { select: { fullName: true } },
        alley: { select: { name: true } },
      },
      take: 20,
    })

    return profiles.map((p) => ({
      userId: p.userId,
      fullName: p.user.fullName,
      displayAbbr: p.user.displayAbbr,
      bio: p.bio,
      ratePerEvent: p.ratePerEvent,
      averageRating: p.averageRating,
      totalReviews: p.totalReviews,
      isVerified: p.isVerified,
      reviews: recentReviews
        .filter((r) => r.scorekeeperId === p.userId)
        .map((r) => ({
          id: r.id,
          organizerName: r.organizer.fullName,
          alleyName: r.alley.name,
          rating: r.ratingGiven,
          reviewText: r.reviewText,
        })),
    }))
  }

  async listMyBookings(organizerId: string) {
    const bookings = await this.prisma.scorekeeperBooking.findMany({
      where: { organizerId },
      include: {
        scorekeeper: { select: { fullName: true } },
        alley: { select: { name: true } },
      },
    })
    return bookings.map((b) => ({
      ...b,
      scorekeeperName: b.scorekeeper.fullName,
      alleyName: b.alley.name,
    }))
  }

  async createBooking(
    organizerId: string,
    input: {
      scorekeeperId: string
      alleyId: string
      tournamentId?: string | null
      eventDate: string
    },
  ) {
    const profile = await this.prisma.scorekeeperProfile.findUnique({
      where: { userId: input.scorekeeperId },
    })
    if (!profile) throw new NotFoundException('Scorekeeper not found.')

    return this.prisma.scorekeeperBooking.create({
      data: {
        organizerId,
        scorekeeperId: input.scorekeeperId,
        alleyId: input.alleyId,
        tournamentId: input.tournamentId ?? null,
        eventDate: input.eventDate,
        status: ScorekeeperBookingStatus.CONFIRMED,
      },
      include: {
        scorekeeper: { select: { fullName: true } },
        alley: { select: { name: true } },
      },
    })
  }

  async submitReview(bookingId: string, input: { ratingGiven: number; reviewText: string }) {
    const booking = await this.prisma.scorekeeperBooking.findUnique({
      where: { id: bookingId },
    })
    if (!booking) throw new NotFoundException('Scorekeeper booking not found.')

    const updatedBooking = await this.prisma.scorekeeperBooking.update({
      where: { id: bookingId },
      data: {
        status: ScorekeeperBookingStatus.COMPLETED,
        ratingGiven: input.ratingGiven,
        reviewText: input.reviewText,
      },
    })

    const ratedBookings = await this.prisma.scorekeeperBooking.findMany({
      where: { scorekeeperId: booking.scorekeeperId, ratingGiven: { not: null } },
    })
    const totalReviews = ratedBookings.length
    const avg =
      totalReviews > 0
        ? ratedBookings.reduce((sum, b) => sum + (b.ratingGiven ?? 0), 0) / totalReviews
        : 5.0

    await this.prisma.scorekeeperProfile.update({
      where: { userId: booking.scorekeeperId },
      data: {
        averageRating: Math.round(avg * 100) / 100,
        totalReviews,
      },
    })

    return updatedBooking
  }
}
