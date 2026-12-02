import { Module } from '@nestjs/common'
import { LaneLockService } from '../../common/utils/lane-lock.service'
import { BookingsController } from './bookings.controller'
import { BookingsService } from './bookings.service'

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, LaneLockService],
  exports: [BookingsService],
})
export class BookingsModule {}
