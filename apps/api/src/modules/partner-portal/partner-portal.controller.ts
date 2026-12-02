import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { blockLanesSchema, createPricingRuleSchema, verifyQrSchema } from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { PartnerPortalService } from './partner-portal.service'

@Controller('api/v1/partner')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PartnerPortalController {
  constructor(private readonly partnerPortalService: PartnerPortalService) {}

  @Get('overview')
  @Roles('ALLEY_OWNER', 'ADMIN', 'ORGANIZER', 'PLAYER')
  getOverview(@CurrentUser() user: AuthUserPayload) {
    return this.partnerPortalService.getPartnerOverview(user.userId)
  }

  @Post('bookings/scan-qr')
  @Roles('ALLEY_OWNER', 'ADMIN', 'ORGANIZER', 'PLAYER')
  scanQr(@Body(new ZodValidationPipe(verifyQrSchema)) body: { qrTicketCode: string }) {
    return this.partnerPortalService.verifyBookingQr(body.qrTicketCode)
  }

  @Post('alleys/:id/block-lanes')
  @Roles('ALLEY_OWNER', 'ADMIN', 'ORGANIZER', 'PLAYER')
  blockLanes(
    @Param('id') alleyId: string,
    @Body(new ZodValidationPipe(blockLanesSchema))
    body: {
      laneNumbers: number[]
      blockDate: string
      startTime: string
      endTime: string
      reason: string
    },
  ) {
    return this.partnerPortalService.blockLanes(alleyId, body)
  }

  @Post('alleys/:id/pricing-rules')
  @Roles('ALLEY_OWNER', 'ADMIN', 'ORGANIZER', 'PLAYER')
  createPricingRule(
    @Param('id') alleyId: string,
    @Body(new ZodValidationPipe(createPricingRuleSchema))
    body: {
      ruleName: string
      daysOfWeek: number[]
      startTime: string
      endTime: string
      discountedHourlyRate: number
      isActive: boolean
    },
  ) {
    return this.partnerPortalService.createPricingRule(alleyId, body)
  }
}
