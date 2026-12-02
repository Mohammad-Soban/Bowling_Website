import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common'
import { requestOtpSchema, verifyOtpSchema } from '@repo/shared-validators'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { PrismaService } from '../../prisma/prisma.service'
import { AuthService } from './auth.service'

@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('request-otp')
  requestOtp(@Body(new ZodValidationPipe(requestOtpSchema)) body: { phoneNumber: string }) {
    return this.authService.requestOtp(body.phoneNumber)
  }

  @Post('verify-otp')
  verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema))
    body: { phoneNumber: string; otp: string; fullName?: string; displayAbbr?: string },
  ) {
    return this.authService.verifyOtp(body)
  }

  @Get('demo-personas')
  listDemoPersonas() {
    return this.authService.listDemoPersonas()
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: AuthUserPayload) {
    return this.prisma.user.findUnique({
      where: { id: user.userId },
      include: { playerStats: true },
    })
  }
}
