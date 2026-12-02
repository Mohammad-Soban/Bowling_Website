import { Module } from '@nestjs/common'
import { ScorekeepersController } from './scorekeepers.controller'
import { ScorekeepersService } from './scorekeepers.service'

@Module({
  controllers: [ScorekeepersController],
  providers: [ScorekeepersService],
  exports: [ScorekeepersService],
})
export class ScorekeepersModule {}
