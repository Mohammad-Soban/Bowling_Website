'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CircleDot,
  Clock3,
  Crown,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react'
import { VenueBadge } from '@repo/ui-kit'
import type { BowlingAlleyDTO, MatchDTO, TournamentDTO } from '@repo/shared-types'
import { apiRequest } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'
import { StrikeHeroShowcase } from '@/features/hero-3d/StrikeHeroShowcase'
import { AdSlotWrapper } from '@/components/ads/AdSlotWrapper'

export default function HomePage() {
  const { user, selectedCity, refreshUser } = useAuth()
  const [leadForm, setLeadForm] = useState({
    alleyName: '',
    city: 'Bengaluru',
    laneCount: '10',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
  })
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null)
  const [subscribing, setSubscribing] = useState(false)
  const [plusFeedback, setPlusFeedback] = useState<string | null>(null)

  const { data: alleys = [] } = useQuery({
    queryKey: ['alleys', selectedCity],
    queryFn: () =>
      apiRequest<BowlingAlleyDTO[]>(
        `/api/v1/alleys?city=${encodeURIComponent(selectedCity)}`,
        { skipAuth: true },
      ),
  })

  const { data: matches = [] } = useQuery({
    queryKey: ['matches'],
    queryFn: () => apiRequest<MatchDTO[]>('/api/v1/matches', { skipAuth: true }),
  })

  const { data: tournaments = [] } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => apiRequest<TournamentDTO[]>('/api/v1/tournaments', { skipAuth: true }),
  })

  const { data: profileData } = useQuery({
    queryKey: ['profile-home', user?.id],
    queryFn: () =>
      apiRequest<{
        user: { playerStats: { totalGames: number; verifiedGames: number; averageScore: number; verifiedHighScore: number; totalStrikes: number } | null }
      }>(`/api/v1/users/${user?.id || 'user-arjun'}/profile`, { skipAuth: true }),
  })

  const featuredAlley = alleys[0]
  const featuredTournament = tournaments[0]
  const stats = profileData?.user?.playerStats

  async function handlePartnerLeadSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLeadFeedback(null)
    try {
      await apiRequest('/api/v1/alleys/partner-leads', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          alleyName: leadForm.alleyName,
          city: leadForm.city,
          laneCount: Number.parseInt(leadForm.laneCount, 10) || 8,
          contactName: leadForm.contactName,
          contactPhone: leadForm.contactPhone,
          contactEmail: leadForm.contactEmail,
        }),
      })
      setLeadFeedback('Quote request received! Our partner onboarding team will reach out within 24 hours.')
      setLeadForm({
        alleyName: '',
        city: 'Bengaluru',
        laneCount: '10',
        contactName: '',
        contactPhone: '',
        contactEmail: '',
      })
    } catch (err) {
      setLeadFeedback(err instanceof Error ? err.message : 'Unable to submit lead right now.')
    }
  }

  async function handleUpgradePlus() {
    setSubscribing(true)
    setPlusFeedback(null)
    try {
      await apiRequest('/api/v1/subscriptions/plus', {
        method: 'POST',
        body: JSON.stringify({ planTier: 'INTRO_3M_100' }),
      })
      await refreshUser()
      setPlusFeedback('Welcome to Rollcall Plus! Ads are now hidden and deep analytics are unlocked.')
    } catch (err) {
      setPlusFeedback(err instanceof Error ? err.message : 'Subscription failed.')
    } finally {
      setSubscribing(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> {selectedCity.toUpperCase()} · LIVE PLATFORM
          </div>
          <h1>
            Hey, {user?.fullName?.split(' ')[0] ?? 'Arjun'}
            <span className="heading-period">.</span>
          </h1>
          <p>Your local bowling scene, verified matches, brackets, and lane bookings in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/book/alleys" className="secondary-button">
            Find a lane
          </Link>
          <Link href="/scores/live" className="primary-button">
            <Plus size={16} /> Start a match
          </Link>
        </div>
      </div>

      <StrikeHeroShowcase alleyCount={alleys.length || 4} startingPrice={280} />

      {/* 4 Live Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <article className="panel p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="w-7 h-7 rounded-lg bg-[#f7ece3] text-[#b86f49] grid place-items-center">
              <CircleDot size={16} />
            </span>
            <span className="text-[11px] font-bold text-[#64846b]">Verified</span>
          </div>
          <p className="text-[10px] font-bold tracking-wider text-[#969a94] m-0">GAMES LOGGED</p>
          <div className="flex items-baseline justify-between mt-1">
            <strong className="text-2xl font-bold text-[#293a30]">
              {stats?.totalGames ?? 44}
            </strong>
            <span className="text-[11px] text-[#92968f]">
              {stats?.verifiedGames ?? 38} venue verified
            </span>
          </div>
        </article>

        <article className="panel p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="w-7 h-7 rounded-lg bg-[#eaf1eb] text-[#52765e] grid place-items-center">
              <ChartNoAxesCombined size={16} />
            </span>
            <span className="text-[11px] font-bold text-[#64846b]">Rolling</span>
          </div>
          <p className="text-[10px] font-bold tracking-wider text-[#969a94] m-0">YOUR AVERAGE</p>
          <div className="flex items-baseline justify-between mt-1">
            <strong className="text-2xl font-bold text-[#293a30]">
              {stats?.averageScore ?? 178.4}
            </strong>
            <span className="text-[11px] text-[#92968f]">
              {stats?.totalStrikes ?? 142} strikes
            </span>
          </div>
        </article>

        <article className="panel p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="w-7 h-7 rounded-lg bg-[#f0edf6] text-[#7d6a9f] grid place-items-center">
              <Crown size={16} />
            </span>
            <span className="text-[11px] font-bold text-[#64846b]">King Badge</span>
          </div>
          <p className="text-[10px] font-bold tracking-wider text-[#969a94] m-0">PARTNER ALLEYS</p>
          <div className="flex items-baseline justify-between mt-1">
            <strong className="text-2xl font-bold text-[#293a30]">{alleys.length || 4}</strong>
            <span className="text-[11px] text-[#92968f]">in {selectedCity}</span>
          </div>
        </article>

        <article className="panel p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="w-7 h-7 rounded-lg bg-[#eaf0f4] text-[#61829c] grid place-items-center">
              <Trophy size={16} />
            </span>
            <span className="text-[11px] font-bold text-[#64846b]">GPS Shield</span>
          </div>
          <p className="text-[10px] font-bold tracking-wider text-[#969a94] m-0">VERIFIED HIGH</p>
          <div className="flex items-baseline justify-between mt-1">
            <strong className="text-2xl font-bold text-[#293a30]">
              {stats?.verifiedHighScore ?? 212}
            </strong>
            <span className="text-[11px] text-[#92968f]">At Strike Zone</span>
          </div>
        </article>
      </section>

      {/* Core Features Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          {
            href: '/scores/live',
            icon: Activity,
            title: 'Live Scoring & GPS Shield',
            desc: '10-frame grid or quick entry + Dual-Captain OTP confirmation.',
          },
          {
            href: '/scores/tournaments',
            icon: Trophy,
            title: 'Tournaments & Brackets',
            desc: 'Round Robin, Group Stage conversion & organizer point logs.',
          },
          {
            href: '/book/alleys',
            icon: MapPin,
            title: 'Lane Booking & Split-Bill',
            desc: 'Happy hours, shoe & F&B add-ons, ₹25 off & UPI split links.',
          },
          {
            href: '/book/organizers',
            icon: UserCheck,
            title: 'Verified Scorekeepers',
            desc: 'Hire rated league officials for corporate & club nights.',
          },
        ].map(({ href, icon: Icon, title, desc }) => (
          <Link
            key={href}
            href={href}
            className="panel p-4 no-underline hover:border-[#b9c8ba] transition flex flex-col justify-between"
          >
            <div>
              <div className="w-8 h-8 rounded-lg bg-[#edf2ed] text-[#2e4b3d] grid place-items-center mb-3">
                <Icon size={17} />
              </div>
              <h3 className="text-sm font-bold text-[#26392f] m-0">{title}</h3>
              <p className="text-xs text-[#858a83] mt-1 mb-3 leading-relaxed">{desc}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2e4b3d]">
              Open module <ArrowRight size={13} />
            </span>
          </Link>
        ))}
      </section>

      <AdSlotWrapper slotLabel="Home Feed Sponsor" />

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_0.95fr] gap-4">
        <div className="space-y-4">
          <section className="panel p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="section-kicker">HAPPENING NOW</div>
                <h2 className="text-base font-bold text-[#2b3a30] m-0 mt-1">Live & recent matches</h2>
              </div>
              <Link href="/scores/live" className="text-xs font-bold text-[#2e4b3d] no-underline inline-flex items-center gap-1">
                All scores <ArrowRight size={14} />
              </Link>
            </div>

            <div className="divide-y divide-[#f0f0ec]">
              {matches.slice(0, 4).map((match) => {
                const title = match.isTeamMatch && match.teams.length >= 2
                  ? `${match.teams[0].teamName} vs ${match.teams[1].teamName}`
                  : `${match.participants[0]?.playerNameSnapshot ?? 'Bowler'} · solo game`
                const scoreText = match.isTeamMatch && match.teams.length >= 2
                  ? `${match.teams[0].totalScore} — ${match.teams[1].totalScore}`
                  : `${match.participants[0]?.finalScore ?? 0}`
                return (
                  <article key={match.id} className="py-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#f4e8dc] text-[#77583e] grid place-items-center text-xs font-bold shrink-0">
                      {match.participants[0]?.abbrSnapshot ?? 'RC'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xs font-bold text-[#3c433b] m-0 truncate">{title}</h3>
                        <VenueBadge verified={match.isVenueVerified} />
                      </div>
                      <p className="text-[11px] text-[#9a9e97] m-0 mt-1 flex items-center gap-1.5">
                        <MapPin size={11} /> {match.alleyName ?? 'Custom Venue'}
                        <span>·</span>
                        <Clock3 size={11} /> {match.status}
                      </p>
                    </div>
                    <strong className="text-sm font-bold text-[#2e4b3d]">{scoreText}</strong>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Plus Membership Promo Card */}
          <section className="panel p-5 bg-[#f5f2eb] border-[#e7dfd0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#84643c] uppercase tracking-wider">
                <Sparkles size={13} /> ROLLCALL PLUS MEMBERSHIP
              </div>
              <h3 className="text-base font-bold text-[#26392f] mt-1 mb-1">
                Go Ad-Free + Unlock Deep Frame Analytics
              </h3>
              <p className="text-xs text-[#6e6b62] m-0">
                Introductory offer: <strong>₹100 / 3 months</strong> (then ₹200 / 3 months).
                Hides all Google & Meta ads across web and mobile.
              </p>
              {plusFeedback && (
                <p className="text-xs font-semibold text-[#2e4b3d] mt-2 mb-0">{plusFeedback}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleUpgradePlus}
              disabled={subscribing || user?.isPlusMember}
              className="primary-button shrink-0"
            >
              {user?.isPlusMember ? 'Plus Active ✓' : subscribing ? 'Activating...' : 'Activate ₹100 / 3M'}
            </button>
          </section>
        </div>

        <div className="space-y-4">
          {featuredAlley && (
            <section className="panel p-4">
              <div className="section-kicker">NEAR YOUR NEIGHBORHOOD</div>
              <h2 className="text-base font-bold text-[#2b3a30] mt-1 mb-3">Local favorite</h2>
              <div
                className="relative h-36 rounded-lg overflow-hidden mb-3"
                style={{
                  background: "url('/bowling-hero.png') center / cover no-repeat",
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#101a14]/90 to-transparent" />
                <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-[#151c18]/80 text-white text-[11px] font-bold">
                  ★ {featuredAlley.rating} ({featuredAlley.reviewCount})
                </div>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#55715b]/80 text-[9px] font-bold">
                    <Check size={10} /> PARTNER ALLEY
                  </span>
                  <h3 className="text-base font-bold m-0 mt-1">{featuredAlley.name}</h3>
                  <p className="text-[11px] text-white/85 m-0">{featuredAlley.address}</p>
                </div>
              </div>
              {featuredAlley.kingOfAlleyWeekly && (
                <div className="mb-3 px-3 py-2 rounded-lg bg-[#f6f0e5] text-[#815b2c] text-xs flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Crown size={13} /> King: {featuredAlley.kingOfAlleyWeekly.fullName}
                  </span>
                  <strong>{featuredAlley.kingOfAlleyWeekly.score} pts</strong>
                </div>
              )}
              <div className="flex items-center justify-between mb-3">
                <div>
                  <small className="text-[10px] text-[#969a94] block">BASE RATE</small>
                  <strong className="text-base text-[#2e4b3d]">
                    ₹{featuredAlley.baseHourlyRate} <span className="text-xs font-normal">/ hr</span>
                  </strong>
                </div>
                {featuredAlley.pricingRules && featuredAlley.pricingRules.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-1 rounded bg-[#edf2ed] text-[#2e4b3d]">
                    Happy Hour ₹{featuredAlley.pricingRules[0].discountedHourlyRate}/hr
                  </span>
                )}
              </div>
              <Link href="/book/alleys" className="primary-button w-full">
                See available lanes <ArrowRight size={14} />
              </Link>
            </section>
          )}

          {featuredTournament && (
            <section className="rounded-xl p-4 bg-[#354b3b] text-[#f7f3eb] relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="w-7 h-7 rounded-lg bg-white/10 text-[#e8c28e] grid place-items-center">
                  <Trophy size={16} />
                </span>
                <span className="text-[10px] font-bold text-[#e8c895] tracking-wider">
                  {featuredTournament.status} · ROUND {featuredTournament.currentRound}
                </span>
              </div>
              <p className="text-[10px] text-[#c8d0c4] m-0">FEATURED TOURNAMENT</p>
              <h3 className="text-lg font-bold mt-1 mb-2">{featuredTournament.title}</h3>
              <div className="flex items-center justify-between text-xs text-[#d6ddd4] mb-3">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} /> {featuredTournament.format.replace('_', ' ')}
                </span>
                <span>{featuredTournament.teams.length} teams</span>
              </div>
              <Link
                href="/scores/tournaments"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ebc68e] no-underline"
              >
                Open live standings <ArrowRight size={13} />
              </Link>
            </section>
          )}
        </div>
      </div>

      {/* B2B Alley Partner Onboarding Form */}
      <section className="panel p-5">
        <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
          <div className="max-w-md">
            <div className="section-kicker">
              <Building2 size={12} /> B2B ALLEY PARTNER ONBOARDING
            </div>
            <h2 className="text-lg font-bold text-[#26392f] mt-1 mb-2">
              Own a Bowling Alley? Join Rollcall’s Booking Network.
            </h2>
            <p className="text-xs text-[#858a83] leading-relaxed m-0">
              Fill empty weekday lanes with dynamic off-peak pricing, verify QR tickets at the
              desk, and receive automated UPI settlements via Cashfree Easy Split.
            </p>
          </div>

          <form onSubmit={handlePartnerLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full md:max-w-xl">
            <input
              required
              placeholder="Alley Name (e.g. Spare Hub)"
              value={leadForm.alleyName}
              onChange={(e) => setLeadForm({ ...leadForm, alleyName: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <input
              required
              placeholder="City"
              value={leadForm.city}
              onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <input
              required
              type="number"
              min={1}
              placeholder="Lane Count"
              value={leadForm.laneCount}
              onChange={(e) => setLeadForm({ ...leadForm, laneCount: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <input
              required
              placeholder="Contact Name"
              value={leadForm.contactName}
              onChange={(e) => setLeadForm({ ...leadForm, contactName: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <input
              required
              placeholder="10-digit Mobile (e.g. 9845012345)"
              value={leadForm.contactPhone}
              onChange={(e) => setLeadForm({ ...leadForm, contactPhone: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <input
              type="email"
              placeholder="Work Email (optional)"
              value={leadForm.contactEmail}
              onChange={(e) => setLeadForm({ ...leadForm, contactEmail: e.target.value })}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 mt-1">
              {leadFeedback ? (
                <span className="text-xs font-semibold text-[#2e4b3d]">{leadFeedback}</span>
              ) : (
                <span className="text-[11px] text-[#858a83] inline-flex items-center gap-1">
                  <ShieldCheck size={13} /> Zero setup fee · Instant partner portal
                </span>
              )}
              <button type="submit" className="primary-button">
                Request Partner Quote <ArrowRight size={14} />
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}
