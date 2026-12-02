import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { PrismaService } from '../../prisma/prisma.service'
import type { AuthUserPayload } from '../decorators/current-user.decorator'

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>
      user?: AuthUserPayload
    }>()

    const authHeader = request.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim()
      try {
        const decoded = await this.jwtService.verifyAsync<{
          sub: string
          phoneNumber: string
          role: string
        }>(token)
        const user = await this.prisma.user.findUnique({ where: { id: decoded.sub } })
        if (!user) throw new UnauthorizedException('User account no longer exists.')
        request.user = {
          userId: user.id,
          phoneNumber: user.phoneNumber,
          role: user.role,
          isPlusMember: user.isPlusMember,
        }
        return true
      } catch {
        throw new UnauthorizedException('Invalid or expired session token.')
      }
    }

    // Local development convenience header for quick persona switching in demo mode
    const demoUserId = request.headers['x-demo-user-id']
    if (process.env.NODE_ENV !== 'production' && demoUserId) {
      const user = await this.prisma.user.findUnique({ where: { id: demoUserId } })
      if (user) {
        request.user = {
          userId: user.id,
          phoneNumber: user.phoneNumber,
          role: user.role,
          isPlusMember: user.isPlusMember,
        }
        return true
      }
    }

    throw new UnauthorizedException('Authentication required.')
  }
}
