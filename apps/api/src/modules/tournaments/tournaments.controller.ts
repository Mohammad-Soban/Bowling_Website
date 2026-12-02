import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import {
  adjustPointsSchema,
  advanceRoundSchema,
  convertFormatSchema,
  createTournamentSchema,
  recordRoundScoreSchema,
} from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { TournamentsService } from './tournaments.service'

@Controller('api/v1/tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  listTournaments() {
    return this.tournamentsService.listTournaments()
  }

  @Get(':id')
  getTournament(@Param('id') id: string) {
    return this.tournamentsService.getTournamentById(id)
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  createTournament(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(createTournamentSchema))
    body: {
      title: string
      alleyId: string
      assignedScorekeeperId?: string | null
      format: string
      isCumulativeScoring: boolean
      teams: { teamName: string; squadId?: string | null; groupName?: string | null }[]
    },
  ) {
    return this.tournamentsService.createTournament(user.userId, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/round-scores')
  recordRoundScore(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(recordRoundScoreSchema))
    body: { tournamentTeamId: string; roundNumber: number; roundScore: number },
  ) {
    return this.tournamentsService.recordRoundScore(id, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/adjust-points')
  adjustPoints(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(adjustPointsSchema))
    body: {
      tournamentTeamId: string
      roundNumber: number
      penaltyOrBonusPoints: number
      adjustmentReason: string
    },
  ) {
    return this.tournamentsService.adjustPoints(id, body)
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/convert-format')
  convertFormat(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(convertFormatSchema)) body: { atRound?: number },
  ) {
    return this.tournamentsService.convertToRoundRobin(id, body.atRound)
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/scoring-mode')
  toggleScoringMode(
    @Param('id') id: string,
    @Body() body: { isCumulativeScoring: boolean },
  ) {
    return this.tournamentsService.toggleScoringMode(id, Boolean(body.isCumulativeScoring))
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/advance-round')
  advanceRound(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(advanceRoundSchema))
    body: { advanceTopN?: number; markAsFinal: boolean },
  ) {
    return this.tournamentsService.advanceRound(id, body)
  }
}
