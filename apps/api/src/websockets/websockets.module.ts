import { Global, Module } from '@nestjs/common'
import { LiveScoreGateway } from './live-score.gateway'
import { ConfirmationGateway } from './confirmation.gateway'

@Global()
@Module({
  providers: [LiveScoreGateway, ConfirmationGateway],
  exports: [LiveScoreGateway, ConfirmationGateway],
})
export class WebsocketsModule {}
