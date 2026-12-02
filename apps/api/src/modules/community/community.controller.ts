import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { createCommunityPostSchema } from '@repo/shared-validators'
import { CurrentUser, type AuthUserPayload } from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe'
import { CommunityService } from './community.service'

@Controller('api/v1/community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Get('posts')
  listPosts() {
    return this.communityService.listPosts()
  }

  @UseGuards(JwtAuthGuard)
  @Post('posts')
  createPost(
    @CurrentUser() user: AuthUserPayload,
    @Body(new ZodValidationPipe(createCommunityPostSchema))
    body: { content: string; mediaUrls: string[] },
  ) {
    return this.communityService.createPost(user.userId, body)
  }

  @Post('posts/:id/like')
  likePost(@Param('id') id: string) {
    return this.communityService.likePost(id)
  }
}
