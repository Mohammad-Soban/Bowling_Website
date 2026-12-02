import { Module } from '@nestjs/common'
import { APP_INTERCEPTOR } from '@nestjs/core'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'
import { AlleysModule } from './modules/alleys/alleys.module'
import { AuthModule } from './modules/auth/auth.module'
import { BookingsModule } from './modules/bookings/bookings.module'
import { CommunityModule } from './modules/community/community.module'
import { MatchesModule } from './modules/matches/matches.module'
import { MediaModule } from './modules/media/media.module'
import { PartnerPortalModule } from './modules/partner-portal/partner-portal.module'
import { PaymentsModule } from './modules/payments/payments.module'
import { ScorekeepersModule } from './modules/scorekeepers/scorekeepers.module'
import { TournamentsModule } from './modules/tournaments/tournaments.module'
import { UsersModule } from './modules/users/users.module'
import { PrismaModule } from './prisma/prisma.module'
import { WebsocketsModule } from './websockets/websockets.module'
import { SplitExpiryWorker } from './workers/split-expiry.worker'

@Module({
  imports: [
    PrismaModule,
    WebsocketsModule,
    PaymentsModule,
    MediaModule,
    AuthModule,
    UsersModule,
    AlleysModule,
    BookingsModule,
    PartnerPortalModule,
    ScorekeepersModule,
    MatchesModule,
    TournamentsModule,
    CommunityModule,
  ],
  providers: [
    SplitExpiryWorker,
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule {}
