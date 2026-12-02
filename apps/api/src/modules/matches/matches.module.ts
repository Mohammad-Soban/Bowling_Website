import { Module } from '@nestjs/common'
import { LeaderboardWorker } from '../../workers/leaderboard.worker'
import { MatchesController } from './matches.controller'
import { MatchesService } from './matches.service'

@Module({
  controllers: [MatchesController],
  providers: [MatchesService, LeaderboardWorker],
  exports: [MatchesService],
})
export class MatchesModule {}
