import { Module } from '@nestjs/common'
import { PartnerPortalController } from './partner-portal.controller'
import { PartnerPortalService } from './partner-portal.service'

@Module({
  controllers: [PartnerPortalController],
  providers: [PartnerPortalService],
  exports: [PartnerPortalService],
})
export class PartnerPortalModule {}
