import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class AuthService {
  // Local dev OTP store (accepts generated OTP or '123456' in dev mode)
  private readonly pendingOtps = new Map<string, { code: string; expiresAt: number }>()

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private normalizePhone(phone: string): string {
    return phone.replace(/^\+91/, '').trim()
  }

  async requestOtp(phoneNumber: string) {
    const normalized = this.normalizePhone(phoneNumber)
    const code = '123456'
    this.pendingOtps.set(normalized, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
    })
    return {
      phoneNumber: normalized,
      sent: true,
      devOtpHint: process.env.NODE_ENV !== 'production' ? code : undefined,
    }
  }

  async verifyOtp(input: {
    phoneNumber: string
    otp: string
    fullName?: string
    displayAbbr?: string
  }) {
    const normalized = this.normalizePhone(input.phoneNumber)
    const record = this.pendingOtps.get(normalized)
    const devBypass = process.env.NODE_ENV !== 'production' && input.otp === '123456'

    if (!devBypass && (!record || record.expiresAt < Date.now() || record.code !== input.otp)) {
      throw new UnauthorizedException('Invalid or expired OTP.')
    }
    this.pendingOtps.delete(normalized)

    let user = await this.prisma.user.findUnique({ where: { phoneNumber: normalized } })
    if (!user) {
      const name = input.fullName?.trim() || `Bowler ${normalized.slice(-4)}`
      const abbr = (input.displayAbbr?.trim() || name.slice(0, 3)).toUpperCase().slice(0, 4)
      user = await this.prisma.user.create({
        data: {
          phoneNumber: normalized,
          fullName: name,
          displayAbbr: abbr,
          role: 'PLAYER',
          isShadowAccount: false,
          playerStats: { create: {} },
        },
      })
    } else if (user.isShadowAccount) {
      // Shadow account auto-linking on first login
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isShadowAccount: false,
          fullName: input.fullName?.trim() || user.fullName,
          displayAbbr: input.displayAbbr?.trim()?.toUpperCase().slice(0, 4) || user.displayAbbr,
        },
      })
    }

    const payload = { sub: user.id, phoneNumber: user.phoneNumber, role: user.role }
    const accessToken = await this.jwtService.signAsync(payload, { expiresIn: '7d' })
    const refreshToken = await this.jwtService.signAsync(payload, { expiresIn: '30d' })

    return {
      accessToken,
      refreshToken,
      user,
    }
  }

  async listDemoPersonas() {
    return this.prisma.user.findMany({
      where: { isShadowAccount: false },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        phoneNumber: true,
        fullName: true,
        displayAbbr: true,
        role: true,
        isPlusMember: true,
      },
    })
  }
}
