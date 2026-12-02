import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class SplitExpiryWorker {
  constructor(private readonly prisma: PrismaService) {}

  async expireStalePendingBookings(olderThanHours = 24): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
    const stale = await this.prisma.laneBooking.findMany({
      where: {
        paymentStatus: 'PENDING',
        createdAt: { lt: cutoff },
      },
      select: { id: true },
    })

    if (stale.length === 0) return 0

    await this.prisma.laneBooking.updateMany({
      where: { id: { in: stale.map((b) => b.id) } },
      data: { paymentStatus: 'REFUNDED' },
    })
    return stale.length
  }
}
