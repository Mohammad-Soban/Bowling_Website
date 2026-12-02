'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, Crown, Plus, ShieldCheck, Sparkles, Trophy, Users } from 'lucide-react'
import { VenueBadge } from '@repo/ui-kit'
import { apiRequest } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'

interface ProfileOverview {
  user: {
    id: string
    fullName: string
    displayAbbr: string | null
    phoneNumber: string
    role: string
    isPlusMember: boolean
    playerStats: {
      totalGames: number
      verifiedGames: number
      totalPins: number
      highScore: number
      verifiedHighScore: number
      totalStrikes: number
      totalSpares: number
      averageScore: number
    } | null
    awards: {
      id: string
      awardType: string
      title: string
      awardedAt: string
      alley?: { name: string } | null
    }[]
    squadMemberships: {
      squad: {
        id: string
        name: string
        members: {
          user: { id: string; fullName: string; displayAbbr: string | null; phoneNumber: string }
        }[]
      }
    }[]
    _count: { followers: number; following: number }
  }
  matchHistory: {
    matchId: string
    alleyName: string
    city: string
    isVenueVerified: boolean
    status: string
    finalScore: number
    strikesCount: number
    sparesCount: number
    isTeamMvp: boolean
    playedAt: string
  }[]
}

export function ProfileFeature({ activeTab }: { activeTab: 'stats' | 'squads' | 'awards' }) {
  const { user, refreshUser } = useAuth()
  const queryClient = useQueryClient()
  const [filterMode, setFilterMode] = useState<'ALL' | 'VERIFIED' | 'UNVERIFIED'>('ALL')
  const [squadName, setSquadName] = useState('')
  const [membersText, setMembersText] = useState('Rohan Deshmukh:9845033333:ROH')
  const [feedback, setFeedback] = useState<string | null>(null)

  const targetUserId = user?.id || 'user-arjun'

  const { data: profile } = useQuery({
    queryKey: ['profile-detail', targetUserId],
    queryFn: () =>
      apiRequest<ProfileOverview>(`/api/v1/users/${targetUserId}/profile`, { skipAuth: true }),
  })

  async function handleUpgradePlus(planTier: 'INTRO_3M_100' | 'REGULAR_3M_200') {
    await apiRequest('/api/v1/subscriptions/plus', {
      method: 'POST',
      body: JSON.stringify({ planTier }),
    })
    await refreshUser()
    await queryClient.invalidateQueries({ queryKey: ['profile-detail', targetUserId] })
    setFeedback('Rollcall Plus activated! Ad-free mode & deep frame analytics enabled.')
  }

  async function handleCreateSquad(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    const members = membersText
      .split(',')
      .map((entry) => {
        const [fullName, phoneNumber, displayAbbr] = entry.split(':').map((s) => s.trim())
        return {
          fullName: fullName || 'Teammate',
          phoneNumber: phoneNumber || '9845099999',
          displayAbbr: displayAbbr || undefined,
        }
      })
      .filter((m) => m.phoneNumber.length >= 10)

    await apiRequest('/api/v1/squads', {
      method: 'POST',
      body: JSON.stringify({ name: squadName, members }),
    })
    setSquadName('')
    await queryClient.invalidateQueries({ queryKey: ['profile-detail', targetUserId] })
    await queryClient.invalidateQueries({ queryKey: ['squads'] })
    setFeedback('Squad created & teammates linked (shadow profiles auto-created if unregistered)!')
  }

  const stats = profile?.user.playerStats
  const filteredHistory = (profile?.matchHistory ?? []).filter((m) => {
    if (filterMode === 'VERIFIED') return m.isVenueVerified
    if (filterMode === 'UNVERIFIED') return !m.isVenueVerified
    return true
  })

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> PLAYER PROFILE &amp; CAREER TELEMETRY
          </div>
          <h1>
            {profile?.user.fullName ?? user?.fullName ?? 'Arjun Kumar'}
            <span className="heading-period">.</span>
          </h1>
          <p>
            {profile?.user.role ?? 'PLAYER'} ·{' '}
            {profile?.user._count.followers ?? 0} followers ·{' '}
            {profile?.user._count.following ?? 0} following
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/profile/stats"
            className={activeTab === 'stats' ? 'primary-button' : 'secondary-button'}
          >
            Stats
          </Link>
          <Link
            href="/profile/squads"
            className={activeTab === 'squads' ? 'primary-button' : 'secondary-button'}
          >
            Squads
          </Link>
          <Link
            href="/profile/awards"
            className={activeTab === 'awards' ? 'primary-button' : 'secondary-button'}
          >
            Awards
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">HIGH SCORE (VERIFIED)</div>
              <div className="text-2xl font-extrabold text-[#2e4b3d] mt-1">
                {stats?.verifiedHighScore ?? 0}
              </div>
              <small className="text-[11px] text-[#858a83]">Overall best: {stats?.highScore ?? 0}</small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">ROLLING AVERAGE</div>
              <div className="text-2xl font-extrabold text-[#26392f] mt-1">
                {stats?.averageScore ?? 0}
              </div>
              <small className="text-[11px] text-[#858a83]">
                {stats?.verifiedGames ?? 0} verified / {stats?.totalGames ?? 0} total
              </small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">TOTAL STRIKES</div>
              <div className="text-2xl font-extrabold text-[#b86f49] mt-1">
                {stats?.totalStrikes ?? 0}
              </div>
              <small className="text-[11px] text-[#858a83]">Spares: {stats?.totalSpares ?? 0}</small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">CAREER PINS</div>
              <div className="text-2xl font-extrabold text-[#26392f] mt-1">
                {stats?.totalPins ?? 0}
              </div>
              <small className="text-[11px] text-[#858a83]">Across all games</small>
            </div>
          </div>

          {/* Plus Membership Deep Analytics */}
          <section className="panel p-5 bg-[#f5f2eb] border-[#e7dfd0]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold text-[#84643c] inline-flex items-center gap-1">
                  <Sparkles size={13} /> ROLLCALL PLUS ANALYTICS
                </div>
                <h2 className="text-base font-bold text-[#26392f] mt-1 mb-1">
                  {profile?.user.isPlusMember
                    ? 'Plus Active · Strike & Spare Efficiency Breakdown'
                    : 'Unlock Deep Frame Analytics & Ad-Free Mode'}
                </h2>
                {profile?.user.isPlusMember ? (
                  <p className="text-xs text-[#555d54] m-0">
                    Strike Rate:{' '}
                    <strong>
                      {stats && stats.totalGames > 0
                        ? ((stats.totalStrikes / (stats.totalGames * 10)) * 100).toFixed(1)
                        : '0'}
                      %
                    </strong>{' '}
                    · Spare Conversion:{' '}
                    <strong>
                      {stats && stats.totalGames > 0
                        ? ((stats.totalSpares / (stats.totalGames * 10)) * 100).toFixed(1)
                        : '0'}
                      %
                    </strong>
                  </p>
                ) : (
                  <p className="text-xs text-[#6e6b62] m-0">
                    ₹100 / 3 months introductory (then ₹200 / 3 months).
                  </p>
                )}
              </div>

              {!profile?.user.isPlusMember && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpgradePlus('INTRO_3M_100')}
                    className="primary-button"
                  >
                    Activate ₹100 / 3M
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Match History Filter */}
          <section className="panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="section-kicker">MATCH HISTORY</div>
              <div className="flex gap-1.5">
                {(['ALL', 'VERIFIED', 'UNVERIFIED'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold border cursor-pointer ${
                      filterMode === mode
                        ? 'bg-[#2e4b3d] text-white border-[#2e4b3d]'
                        : 'bg-white text-[#555d54] border-[#e5e6e0]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#f0f0ec]">
              {filteredHistory.map((m) => (
                <div key={m.matchId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-[#26392f]">{m.alleyName}</strong>
                      <VenueBadge verified={m.isVenueVerified} />
                      {m.isTeamMvp && (
                        <span className="text-[10px] font-bold text-[#815b2c]">★ MVP</span>
                      )}
                    </div>
                    <small className="text-[#858a83]">
                      {new Date(m.playedAt).toLocaleDateString('en-IN')} · {m.strikesCount}X ·{' '}
                      {m.sparesCount}/
                    </small>
                  </div>
                  <strong className="text-base text-[#2e4b3d]">{m.finalScore}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'squads' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleCreateSquad} className="panel p-5 space-y-3">
            <div className="section-kicker">
              <Users size={13} /> CREATE PERMANENT SQUAD / CLUB
            </div>
            <input
              required
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
              placeholder="Squad Name (e.g. Indiranagar Kingpins)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                Members (Name:Phone:ABBR, comma-separated)
              </label>
              <textarea
                rows={3}
                value={membersText}
                onChange={(e) => setMembersText(e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              />
            </div>
            <button type="submit" className="primary-button">
              <Plus size={14} /> Create Squad
            </button>
          </form>

          <section className="panel p-5 space-y-3">
            <div className="section-kicker">MY SQUADS ({profile?.user.squadMemberships.length ?? 0})</div>
            <div className="space-y-3">
              {(profile?.user.squadMemberships ?? []).map(({ squad }) => (
                <div key={squad.id} className="p-3.5 rounded-xl bg-[#fafaf8] border border-[#ecece7]">
                  <strong className="text-sm text-[#26392f]">{squad.name}</strong>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {squad.members.map((m) => (
                      <span
                        key={m.user.id}
                        className="text-[11px] px-2 py-0.5 rounded bg-white border border-[#e5e6e0]"
                      >
                        {m.user.fullName} ({m.user.displayAbbr ?? 'PLR'})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'awards' && (
        <section className="panel p-5 space-y-3">
          <div className="section-kicker">
            <Trophy size={13} /> DIGITAL TROPHY CABINET
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(profile?.user.awards ?? []).map((award) => (
              <div
                key={award.id}
                className="p-4 rounded-xl bg-[#f5f2eb] border border-[#e7dfd0] space-y-1.5"
              >
                <div className="flex items-center justify-between text-[#84643c]">
                  {award.awardType.includes('KING') ? (
                    <Crown size={18} />
                  ) : award.awardType === '300_CLUB' ? (
                    <ShieldCheck size={18} />
                  ) : (
                    <Award size={18} />
                  )}
                  <span className="text-[10px] font-bold">{award.awardType}</span>
                </div>
                <h3 className="text-sm font-bold text-[#26392f] m-0">{award.title}</h3>
                <p className="text-[11px] text-[#7f817a] m-0">
                  {award.alley?.name ?? 'Rollcall League'} ·{' '}
                  {new Date(award.awardedAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
