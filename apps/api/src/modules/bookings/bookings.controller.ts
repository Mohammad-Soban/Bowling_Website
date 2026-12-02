import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common'
import { createBookingSchema, createSplitLinksSchema } from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { BookingsService } from './bookings.service'

@Controller('api/v1/bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('availability')
  getAvailability(
    @Query('alleyId') alleyId: string,
    @Query('date') date: string,
    @Query('startTime') startTime: string,
    @Query('durationHours') durationHours?: string,
  ) {
    return this.bookingsService.getLaneAvailability(
      alleyId,
      date,
      startTime,
      Number.parseInt(durationHours ?? '1', 10) || 1,
    )
  }

  @UseGuards(JwtAuthGuard)
  @Get('my')
  listMyBookings(@CurrentUser() user: AuthUserPayload) {
    return this.bookingsService.listUserBookings(user.userId)
  }

  @UseGuards(JwtAuthGuard)
  @Post('lanes')
  createLaneBooking(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(createBookingSchema))
    body: {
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
    return this.bookingsService.createLaneBooking(user.userId, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/split-links')
  createSplitLinks(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createSplitLinksSchema))
    body: { participants: { payerName: string; payerPhone: string }[] },
  ) {
    return this.bookingsService.createSplitLinks(id, body.participants)
  }

  @Get('split/:splitToken')
  getSplitShare(@Param('splitToken') splitToken: string) {
    return this.bookingsService.getSplitShareByToken(splitToken)
  }

  @Post('split/:splitToken/pay')
  paySplitShare(
    @Param('splitToken') splitToken: string,
    @Body() body?: { provider?: 'CASHFREE' | 'RAZORPAY' },
  ) {
    return this.bookingsService.paySplitShare(splitToken, body?.provider)
  }
}
