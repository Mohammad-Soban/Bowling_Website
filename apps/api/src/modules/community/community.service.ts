import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class CommunityService {
  constructor(private readonly prisma: PrismaService) {}

  async listPosts() {
    const posts = await this.prisma.communityPost.findMany({
      include: {
        author: {
          select: { id: true, fullName: true, displayAbbr: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return posts.map((post) => ({
      id: post.id,
      authorId: post.authorId,
      authorName: post.author.fullName,
      authorAbbr: post.author.displayAbbr,
      authorRole: post.author.role,
      content: post.content,
      mediaUrls: JSON.parse(post.mediaUrlsJson) as string[],
      isSponsoredAd: post.isSponsoredAd,
      likesCount: post.likesCount,
      createdAt: post.createdAt.toISOString(),
    }))
  }

  async createPost(authorId: string, input: { content: string; mediaUrls: string[] }) {
    const post = await this.prisma.communityPost.create({
      data: {
        authorId,
        content: input.content,
        mediaUrlsJson: JSON.stringify(input.mediaUrls),
        isSponsoredAd: false,
      },
      include: {
        author: {
          select: { id: true, fullName: true, displayAbbr: true, role: true },
        },
      },
    })

    return {
      id: post.id,
      authorId: post.authorId,
      authorName: post.author.fullName,
      authorAbbr: post.author.displayAbbr,
      authorRole: post.author.role,
      content: post.content,
      mediaUrls: JSON.parse(post.mediaUrlsJson) as string[],
      isSponsoredAd: post.isSponsoredAd,
      likesCount: post.likesCount,
      createdAt: post.createdAt.toISOString(),
    }
  }

  async likePost(postId: string) {
    const existing = await this.prisma.communityPost.findUnique({ where: { id: postId } })
    if (!existing) throw new NotFoundException('Post not found.')
    return this.prisma.communityPost.update({
      where: { id: postId },
      data: { likesCount: { increment: 1 } },
    })
  }
}
