import { Module } from '@nestjs/common'
import { LeaderboardWorker } from '../../workers/leaderboard.worker'
import { AlleysController } from './alleys.controller'
import { AlleysService } from './alleys.service'

@Module({
  controllers: [AlleysController],
  providers: [AlleysService, LeaderboardWorker],
  exports: [AlleysService, LeaderboardWorker],
})
export class AlleysModule {}
