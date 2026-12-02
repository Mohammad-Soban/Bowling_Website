import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { createScorekeeperBookingSchema, reviewScorekeeperSchema } from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { ScorekeepersService } from './scorekeepers.service'

@Controller('api/v1/scorekeepers')
export class ScorekeepersController {
  constructor(private readonly scorekeepersService: ScorekeepersService) {}

  @Get()
  listScorekeepers() {
    return this.scorekeepersService.listScorekeepers()
  }

  @UseGuards(JwtAuthGuard)
  @Get('bookings/my')
  listMyBookings(@CurrentUser() user: AuthUserPayload) {
    return this.scorekeepersService.listMyBookings(user.userId)
  }

  @UseGuards(JwtAuthGuard)
  @Post('bookings')
  createBooking(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(createScorekeeperBookingSchema))
    body: {
      scorekeeperId: string
      alleyId: string
      tournamentId?: string | null
      eventDate: string
    },
  ) {
    return this.scorekeepersService.createBooking(user.userId, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post('bookings/:id/review')
  submitReview(
    @Param('id') bookingId: string,
    @Body(new ZodValidationPipe(reviewScorekeeperSchema))
    body: { ratingGiven: number; reviewText: string },
  ) {
    return this.scorekeepersService.submitReview(bookingId, body)
  }
}
