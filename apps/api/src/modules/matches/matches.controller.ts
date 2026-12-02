import { Body, Controller, Get, Header, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common'
import type { Response } from 'express'
import type { Frame } from '@repo/bowling-engine'
import {
  confirmMatchSchema,
  createMatchSchema,
  updateMatchScoresSchema,
} from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { SkipTransform } from '../../common/interceptors/transform.interceptor'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { MatchesService } from './matches.service'

@Controller('api/v1/matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get()
  listMatches(@Query('status') status?: string) {
    return this.matchesService.listMatches(status)
  }

  @Get(':id')
  getMatch(@Param('id') id: string) {
    return this.matchesService.getMatchById(id)
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  createMatch(
    @Body(new ZodValidationPipe(createMatchSchema))
    body: {
      alleyId?: string | null
      tournamentId?: string | null
      roundNumber?: number | null
      creatorLat?: number | null
      creatorLng?: number | null
      isTeamMatch: boolean
      scoringMode: string
      teams: { squadId?: string | null; teamName: string }[]
      players: {
        userId?: string
        phoneNumber?: string
        fullName: string
        abbr: string
        teamIndex?: number
      }[]
    },
  ) {
    return this.matchesService.createMatch(body)
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/scores')
  updateScores(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateMatchScoresSchema))
    body: {
      participants: {
        participantId: string
        frameData?: Frame[]
        finalScore?: number
        strikesCount?: number
        sparesCount?: number
      }[]
      offlineScreenImageUrl?: string | null
      submitForConfirmation: boolean
    },
  ) {
    return this.matchesService.updateMatchScores(id, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/confirm')
  confirmMatch(
    @Param('id') id: string,
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(confirmMatchSchema))
    body: { otp?: string; confirmInApp: boolean },
  ) {
    return this.matchesService.confirmFinalScore(id, user.userId, body)
  }

  @Get(':id/story-card')
  @SkipTransform()
  @Header('Content-Type', 'image/svg+xml')
  async getStoryCardSvg(
    @Param('id') id: string,
    @Query('participantId') participantId: string | undefined,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const result = await this.matchesService.generateStoryCard(id, participantId)
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json')
      res.send({ success: true, data: result })
      return
    }
    res.send(result.svg)
  }
}
