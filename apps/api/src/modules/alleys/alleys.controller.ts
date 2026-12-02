import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { partnerLeadSchema } from '@repo/shared-validators'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { AlleysService } from './alleys.service'

@Controller('api/v1/alleys')
export class AlleysController {
  constructor(private readonly alleysService: AlleysService) {}

  @Get()
  listAlleys(@Query('city') city?: string, @Query('search') search?: string) {
    return this.alleysService.listAlleys(city, search)
  }

  @Get(':id')
  getAlley(@Param('id') id: string) {
    return this.alleysService.getAlleyById(id)
  }

  @Get(':id/king-of-alley')
  getKingOfAlley(@Param('id') id: string) {
    return this.alleysService.getKingOfAlley(id)
  }

  @Post('partner-leads')
  createPartnerLead(
    @Body(new ZodValidationPipe(partnerLeadSchema))
    body: {
      alleyName: string
      city: string
      laneCount: number
      contactName: string
      contactPhone: string
      contactEmail?: string
    },
  ) {
    return this.alleysService.createPartnerLead(body)
  }
}
