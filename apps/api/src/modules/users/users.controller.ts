import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common'
import { createSquadSchema, subscribePlusSchema } from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { UsersService } from './users.service'

@Controller('api/v1')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users/:id/profile')
  getProfile(@Param('id') id: string) {
    return this.usersService.getProfileOverview(id)
  }

  @Get('squads')
  listSquads(@Query('userId') userId?: string) {
    return this.usersService.listSquads(userId)
  }

  @UseGuards(JwtAuthGuard)
  @Post('squads')
  createSquad(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(createSquadSchema))
    body: {
      name: string
      logoUrl?: string | null
      members: { phoneNumber: string; fullName: string; displayAbbr?: string }[]
    },
  ) {
    return this.usersService.createSquad(user.userId, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post('users/:id/follow')
  toggleFollow(@CurrentUser() user: AuthUserPayload, @Param('id') targetId: string) {
    return this.usersService.toggleFollow(user.userId, targetId)
  }

  @UseGuards(JwtAuthGuard)
  @Post('subscriptions/plus')
  subscribePlus(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(subscribePlusSchema)) body: { planTier: string },
  ) {
    return this.usersService.subscribePlus(user.userId, body.planTier)
  }
}
