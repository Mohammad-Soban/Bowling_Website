import { Injectable } from '@nestjs/common'

export interface StoryCardData {
  matchId: string
  playerName: string
  playerAbbr: string
  score: number
  strikesCount: number
  sparesCount: number
  alleyName: string
  isVenueVerified: boolean
  completedAt: string
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

@Injectable()
export class MediaService {
  generateStoryCardSvg(data: StoryCardData): string {
    const badgeBg = data.isVenueVerified ? '#edf3ed' : '#f6f0e7'
    const badgeFg = data.isVenueVerified ? '#2e4b3d' : '#9c7656'
    const badgeText = data.isVenueVerified ? '✓ VENUE VERIFIED' : '• REMOTE ENTRY'
    const dateLabel = new Date(data.completedAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e3127"/>
      <stop offset="55%" stop-color="#2e4b3d"/>
      <stop offset="100%" stop-color="#17231c"/>
    </linearGradient>
    <linearGradient id="cardGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#bgGrad)"/>
  <circle cx="920" cy="240" r="260" fill="#c67d4b" fill-opacity="0.15"/>
  <circle cx="140" cy="1680" r="320" fill="#e6be8b" fill-opacity="0.10"/>

  <!-- Brand Header -->
  <text x="90" y="150" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700" letter-spacing="-2">rollcall<tspan fill="#c67d4b">.</tspan></text>
  <text x="90" y="205" fill="#c8d0c4" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="600" letter-spacing="4">MATCH STORY CARD</text>

  <!-- Verification Pill -->
  <rect x="90" y="265" width="340" height="58" rx="14" fill="${badgeBg}"/>
  <text x="260" y="303" text-anchor="middle" fill="${badgeFg}" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${badgeText}</text>

  <!-- Main Glassmorphic Score Card -->
  <rect x="80" y="380" width="920" height="980" rx="44" fill="url(#cardGrad)" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>

  <!-- Player Avatar -->
  <circle cx="540" cy="540" r="95" fill="#e9d3bd"/>
  <text x="540" y="564" text-anchor="middle" fill="#62402d" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="800">${escapeXml(data.playerAbbr)}</text>
  <text x="540" y="695" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="48" font-weight="700">${escapeXml(data.playerName)}</text>
  <text x="540" y="750" text-anchor="middle" fill="#e6be8b" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="600">${escapeXml(data.alleyName)} · ${escapeXml(dateLabel)}</text>

  <!-- Giant Final Score -->
  <text x="540" y="855" text-anchor="middle" fill="#c8d0c4" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" letter-spacing="5">FINAL SCORE</text>
  <text x="540" y="1065" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="220" font-weight="800" letter-spacing="-8">${data.score}</text>

  <!-- Strikes & Spares Split -->
  <rect x="140" y="1145" width="375" height="150" rx="24" fill="#18271f" fill-opacity="0.65"/>
  <text x="327" y="1205" text-anchor="middle" fill="#e6be8b" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="3">STRIKES</text>
  <text x="327" y="1270" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="800">${data.strikesCount} X</text>

  <rect x="565" y="1145" width="375" height="150" rx="24" fill="#18271f" fill-opacity="0.65"/>
  <text x="752" y="1205" text-anchor="middle" fill="#e6be8b" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="3">SPARES</text>
  <text x="752" y="1270" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="800">${data.sparesCount} /</text>

  <!-- Footer / Watermark -->
  <rect x="90" y="1640" width="900" height="160" rx="28" fill="#16221b" fill-opacity="0.75"/>
  <text x="140" y="1705" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700">Rollcall Bowling Network</text>
  <text x="140" y="1752" fill="#c8d0c4" font-family="Arial, Helvetica, sans-serif" font-size="22">Match ID: ${escapeXml(data.matchId.slice(0, 18))}</text>
  <rect x="830" y="1670" width="110" height="100" rx="14" fill="#ffffff"/>
  <text x="885" y="1730" text-anchor="middle" fill="#2e4b3d" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="800">QR</text>
</svg>`
  }
}
