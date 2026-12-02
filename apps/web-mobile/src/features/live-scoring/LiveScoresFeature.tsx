'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Camera,
  CheckCircle2,
  Crown,
  MapPin,
  Navigation,
  Plus,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { createEmptyFrames, isVenueVerified, type Frame } from '@repo/bowling-engine'
import { VenueBadge } from '@repo/ui-kit'
import type { BowlingAlleyDTO, MatchDTO, SquadDTO } from '@repo/shared-types'
import { apiRequest } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'
import { useGeoLocation } from '@/hooks/useGeoLocation'
import { useSocket } from '@/hooks/useSocket'
import { FrameScorecardGrid } from './FrameScorecardGrid'
import { StoryCardModal } from './StoryCardModal'

export function LiveScoresFeature() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { socket, connected } = useSocket()
  const { coords, loading: geoLoading, error: geoError, requestBrowserLocation, simulateLocation } =
    useGeoLocation()

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [storyModal, setStoryModal] = useState<{
    matchId: string
    participantId: string
    playerName: string
    score: number
  } | null>(null)

  // New match wizard state
  const [alleyId, setAlleyId] = useState('alley-strike-zone')
  const [isTeamMatch, setIsTeamMatch] = useState(true)
  const [scoringMode, setScoringMode] = useState<'FRAME_BY_FRAME' | 'FINAL_TOTAL'>('FRAME_BY_FRAME')
  const [teamAName, setTeamAName] = useState('Bengaluru Strikers')
  const [teamBName, setTeamBName] = useState('Pin Pals')
  const [squadIdA, setSquadIdA] = useState('')
  const [player1Name, setPlayer1Name] = useState('Arjun Kumar')
  const [player1Phone, setPlayer1Phone] = useState('9845011111')
  const [player1Abbr, setPlayer1Abbr] = useState('ARJ')
  const [player2Name, setPlayer2Name] = useState('Kiran Kulkarni')
  const [player2Phone, setPlayer2Phone] = useState('9845022222')
  const [player2Abbr, setPlayer2Abbr] = useState('KIR')

  // Live scoring editor state
  const [framesByParticipant, setFramesByParticipant] = useState<Record<string, Frame[]>>({})
  const [quickScoresByParticipant, setQuickScoresByParticipant] = useState<
    Record<string, { finalScore: number; strikesCount: number }>
  >({})
  const [offlinePhoto, setOfflinePhoto] = useState<string | null>(null)
  const [confirmOtp, setConfirmOtp] = useState('123456')
  const [feedback, setFeedback] = useState<string | null>(null)

  const { data: matches = [] } = useQuery({
    queryKey: ['matches'],
    queryFn: () => apiRequest<MatchDTO[]>('/api/v1/matches', { skipAuth: true }),
  })

  const { data: alleys = [] } = useQuery({
    queryKey: ['alleys-all'],
    queryFn: () => apiRequest<BowlingAlleyDTO[]>('/api/v1/alleys', { skipAuth: true }),
  })

  const { data: squads = [] } = useQuery({
    queryKey: ['squads'],
    queryFn: () => apiRequest<SquadDTO[]>('/api/v1/squads', { skipAuth: true }),
  })

  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ?? matches[0] ?? null

  useEffect(() => {
    if (!socket) return
    const onUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] })
    }
    socket.on('feed:match-updated', onUpdate)
    socket.on('match:updated', onUpdate)
    socket.on('match:confirmed', onUpdate)
    return () => {
      socket.off('feed:match-updated', onUpdate)
      socket.off('match:updated', onUpdate)
      socket.off('match:confirmed', onUpdate)
    }
  }, [socket, queryClient])

  useEffect(() => {
    if (!activeMatch) return
    if (socket) {
      socket.emit('match:join', { matchId: activeMatch.id })
    }
    const nextFrames: Record<string, Frame[]> = {}
    const nextQuick: Record<string, { finalScore: number; strikesCount: number }> = {}
    for (const p of activeMatch.participants) {
      const parsed = Array.isArray(p.frameData) && p.frameData.length === 10
        ? (p.frameData as Frame[])
        : createEmptyFrames()
      nextFrames[p.id] = parsed
      nextQuick[p.id] = { finalScore: p.finalScore, strikesCount: p.strikesCount }
    }
    setFramesByParticipant(nextFrames)
    setQuickScoresByParticipant(nextQuick)
    setOfflinePhoto(activeMatch.offlineScreenImageUrl ?? null)
  }, [activeMatch?.id, socket])

  const selectedAlley = alleys.find((a) => a.id === alleyId)
  const gpsPreviewVerified =
    coords && selectedAlley
      ? isVenueVerified(
          { latitude: coords.latitude, longitude: coords.longitude },
          { latitude: selectedAlley.latitude, longitude: selectedAlley.longitude },
        )
      : null

  function handleSelectSquad(id: string) {
    setSquadIdA(id)
    const sq = squads.find((s) => s.id === id)
    if (!sq) return
    setTeamAName(sq.name)
    const firstMember = sq.members?.[0]?.user
    if (firstMember) {
      setPlayer1Name(firstMember.fullName)
      setPlayer1Phone(firstMember.phoneNumber)
      setPlayer1Abbr((firstMember.displayAbbr || firstMember.fullName.slice(0, 3)).toUpperCase())
    }
  }

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    try {
      const created = await apiRequest<MatchDTO>('/api/v1/matches', {
        method: 'POST',
        body: JSON.stringify({
          alleyId,
          creatorLat: coords?.latitude ?? null,
          creatorLng: coords?.longitude ?? null,
          isTeamMatch,
          scoringMode,
          teams: isTeamMatch
            ? [
                { squadId: squadIdA || null, teamName: teamAName },
                { teamName: teamBName },
              ]
            : [],
          players: isTeamMatch
            ? [
                {
                  phoneNumber: player1Phone,
                  fullName: player1Name,
                  abbr: player1Abbr,
                  teamIndex: 0,
                },
                {
                  phoneNumber: player2Phone,
                  fullName: player2Name,
                  abbr: player2Abbr,
                  teamIndex: 1,
                },
              ]
            : [
                {
                  phoneNumber: player1Phone,
                  fullName: player1Name,
                  abbr: player1Abbr,
                },
              ],
        }),
      })
      setWizardOpen(false)
      setSelectedMatchId(created.id)
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      setFeedback(
        created.isVenueVerified
          ? 'Match created with GPS Venue Verified shield!'
          : 'Match created as Remote / Unverified entry (outside 150m alley geofence).',
      )
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to start match.')
    }
  }

  async function handleSaveScores(submitForConfirmation: boolean) {
    if (!activeMatch) return
    setFeedback(null)
    try {
      const participants = activeMatch.participants.map((p) =>
        activeMatch.scoringMode === 'FRAME_BY_FRAME'
          ? {
              participantId: p.id,
              frameData: framesByParticipant[p.id] ?? createEmptyFrames(),
            }
          : {
              participantId: p.id,
              finalScore: quickScoresByParticipant[p.id]?.finalScore ?? 0,
              strikesCount: quickScoresByParticipant[p.id]?.strikesCount ?? 0,
            },
      )

      await apiRequest(`/api/v1/matches/${activeMatch.id}/scores`, {
        method: 'PATCH',
        body: JSON.stringify({
          participants,
          offlineScreenImageUrl: offlinePhoto,
          submitForConfirmation,
        }),
      })
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      setFeedback(
        submitForConfirmation
          ? 'Submitted for Dual-Captain / Opponent confirmation!'
          : 'Live scorecard saved & broadcast to followers.',
      )
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save scorecard.')
    }
  }

  async function handleConfirmMatch(useOtp: boolean) {
    if (!activeMatch) return
    setFeedback(null)
    try {
      await apiRequest(`/api/v1/matches/${activeMatch.id}/confirm`, {
        method: 'POST',
        body: JSON.stringify(useOtp ? { otp: confirmOtp, confirmInApp: false } : { confirmInApp: true }),
      })
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      setFeedback('Final score confirmed! Lifetime player stats & King of the Alley updated.')
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Confirmation failed.')
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setOfflinePhoto(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> LIVE SCORING & ANTI-CHEAT ENGINE ·{' '}
            {connected ? 'SOCKET LIVE' : 'SYNC READY'}
          </div>
          <h1>
            Live scores<span className="heading-period">.</span>
          </h1>
          <p>
            GPS Haversine verification (&le; 150m), Mode A/B scorecards, Dual-Captain OTP confirmation
            &amp; 9:16 Story cards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setWizardOpen((v) => !v)}
          className="primary-button"
        >
          <Plus size={16} /> {wizardOpen ? 'Close Match Wizard' : 'Start New Match'}
        </button>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {/* Start New Match Wizard */}
      {wizardOpen && (
        <form onSubmit={handleCreateMatch} className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="section-kicker">NEW MATCH WIZARD</div>
              <h2 className="text-base font-bold text-[#26392f] m-0 mt-1">
                Configure Venue GPS, Squads &amp; Scoring Mode
              </h2>
            </div>
            {gpsPreviewVerified !== null && <VenueBadge verified={gpsPreviewVerified} />}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                Bowling Alley
              </label>
              <select
                value={alleyId}
                onChange={(e) => setAlleyId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              >
                {alleys.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                Scoring Mode
              </label>
              <select
                value={scoringMode}
                onChange={(e) =>
                  setScoringMode(e.target.value as 'FRAME_BY_FRAME' | 'FINAL_TOTAL')
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              >
                <option value="FRAME_BY_FRAME">Mode A: 10-Frame Scorecard</option>
                <option value="FINAL_TOTAL">Mode B: Quick Score + Strikes</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                GPS Venue Verification
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={requestBrowserLocation}
                  disabled={geoLoading}
                  className="secondary-button text-[11px] flex-1"
                >
                  <Navigation size={13} /> {geoLoading ? 'Locating...' : 'Use Device GPS'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedAlley) {
                      simulateLocation(selectedAlley.latitude, selectedAlley.longitude)
                    }
                  }}
                  className="secondary-button text-[11px]"
                  title="Simulate standing inside the selected alley"
                >
                  Check-in at Alley
                </button>
              </div>
              {geoError && <small className="text-[10px] text-[#b84238]">{geoError}</small>}
              {coords && (
                <small className="text-[10px] text-[#527357] block mt-1">
                  GPS locked ({coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)})
                </small>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#f0f0ec]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#26392f] cursor-pointer">
              <input
                type="checkbox"
                checked={isTeamMatch}
                onChange={(e) => setIsTeamMatch(e.target.checked)}
              />
              Play as Team Match (2 Teams + MVP Tracking)
            </label>

            {isTeamMatch && squads.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#858a83]">Quick-Select Squad:</span>
                <select
                  value={squadIdA}
                  onChange={(e) => handleSelectSquad(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                >
                  <option value="">Manual entry</option>
                  {squads.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-2">
              <div className="text-[11px] font-bold text-[#2e4b3d]">
                {isTeamMatch ? 'Team 1 & Player' : 'Solo Player'}
              </div>
              {isTeamMatch && (
                <input
                  value={teamAName}
                  onChange={(e) => setTeamAName(e.target.value)}
                  placeholder="Team 1 Name"
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                />
              )}
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  value={player1Name}
                  onChange={(e) => setPlayer1Name(e.target.value)}
                  placeholder="Full Name"
                  className="col-span-2 px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                />
                <input
                  value={player1Abbr}
                  onChange={(e) => setPlayer1Abbr(e.target.value.toUpperCase().slice(0, 4))}
                  placeholder="ABBR"
                  className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                />
              </div>
              <input
                value={player1Phone}
                onChange={(e) => setPlayer1Phone(e.target.value)}
                placeholder="10-digit Mobile"
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
              />
            </div>

            {isTeamMatch && (
              <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-2">
                <div className="text-[11px] font-bold text-[#815b2c]">Team 2 &amp; Opponent</div>
                <input
                  value={teamBName}
                  onChange={(e) => setTeamBName(e.target.value)}
                  placeholder="Team 2 Name"
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    value={player2Name}
                    onChange={(e) => setPlayer2Name(e.target.value)}
                    placeholder="Full Name"
                    className="col-span-2 px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                  />
                  <input
                    value={player2Abbr}
                    onChange={(e) => setPlayer2Abbr(e.target.value.toUpperCase().slice(0, 4))}
                    placeholder="ABBR"
                    className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                  />
                </div>
                <input
                  value={player2Phone}
                  onChange={(e) => setPlayer2Phone(e.target.value)}
                  placeholder="10-digit Mobile"
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button type="submit" className="primary-button">
              Initialize Match &amp; Open Scorecard
            </button>
          </div>
        </form>
      )}

      {/* Active Matches Feed + Interactive Scorecard Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.6fr] gap-4">
        <section className="panel p-4 space-y-2">
          <div className="section-kicker">MATCH FEED ({matches.length})</div>
          <div className="divide-y divide-[#f0f0ec]">
            {matches.map((match) => {
              const selected = activeMatch?.id === match.id
              const title =
                match.isTeamMatch && match.teams.length >= 2
                  ? `${match.teams[0].teamName} vs ${match.teams[1].teamName}`
                  : `${match.participants[0]?.playerNameSnapshot ?? 'Solo'} · solo`
              const scoreStr =
                match.isTeamMatch && match.teams.length >= 2
                  ? `${match.teams[0].totalScore} — ${match.teams[1].totalScore}`
                  : `${match.participants[0]?.finalScore ?? 0}`
              return (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => setSelectedMatchId(match.id)}
                  className={`w-full text-left py-3 px-2.5 rounded-lg border-0 cursor-pointer flex items-center justify-between gap-2 ${
                    selected ? 'bg-[#edf2ed]' : 'bg-transparent hover:bg-[#f8f8f5]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-[#26392f] truncate">{title}</span>
                      <VenueBadge verified={match.isVenueVerified} />
                    </div>
                    <p className="text-[11px] text-[#858a83] m-0 mt-1 flex items-center gap-1">
                      <MapPin size={11} /> {match.alleyName ?? 'Custom'} · {match.status}
                    </p>
                  </div>
                  <strong className="text-sm font-extrabold text-[#2e4b3d] shrink-0">
                    {scoreStr}
                  </strong>
                </button>
              )
            })}
          </div>
        </section>

        {activeMatch && (
          <section className="panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#f0f0ec]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <VenueBadge verified={activeMatch.isVenueVerified} />
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#f0f1ed] text-[#4e584f]">
                    {activeMatch.status}
                  </span>
                  <span className="text-[11px] text-[#858a83]">
                    {activeMatch.scoringMode === 'FRAME_BY_FRAME'
                      ? 'Mode A · 10-Frame'
                      : 'Mode B · Quick Summary'}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#26392f] m-0 mt-1.5">
                  {activeMatch.alleyName ?? 'Bowling Venue'}
                </h2>
              </div>

              {activeMatch.participants[0] && (
                <button
                  type="button"
                  onClick={() =>
                    setStoryModal({
                      matchId: activeMatch.id,
                      participantId: activeMatch.participants[0].id,
                      playerName: activeMatch.participants[0].playerNameSnapshot,
                      score: activeMatch.participants[0].finalScore,
                    })
                  }
                  className="secondary-button text-xs"
                >
                  <Share2 size={14} /> Share 9:16 Story
                </button>
              )}
            </div>

            {/* Teams Summary Banner */}
            {activeMatch.isTeamMatch && activeMatch.teams.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeMatch.teams.map((team) => (
                  <div
                    key={team.id}
                    className={`p-3 rounded-lg border flex items-center justify-between ${
                      team.isWinner
                        ? 'bg-[#edf2ed] border-[#96b19d]'
                        : 'bg-[#fafaf8] border-[#ecece7]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-[#26392f] flex items-center gap-1.5">
                        <Users size={13} /> {team.teamName}
                      </div>
                      {team.isWinner && (
                        <span className="text-[10px] font-bold text-[#3f6a46] inline-flex items-center gap-1 mt-0.5">
                          <Crown size={11} /> Match Winner
                        </span>
                      )}
                    </div>
                    <strong className="text-xl font-extrabold text-[#2e4b3d]">
                      {team.totalScore}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            {/* Participants Scoring Interfaces */}
            <div className="space-y-4">
              {activeMatch.participants.map((p) => {
                const locked = activeMatch.status === 'COMPLETED'
                return (
                  <div key={p.id} className="p-3.5 rounded-xl border border-[#ecece7] bg-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-[#e9d3bd] text-[#62402d] grid place-items-center text-[10px] font-bold">
                          {p.abbrSnapshot}
                        </span>
                        <strong className="text-sm text-[#26392f]">{p.playerNameSnapshot}</strong>
                        {p.isTeamMvp && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#f5f2eb] text-[#815b2c]">
                            ★ Team MVP
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-[#2e4b3d]">
                        {p.finalScore} pts · {p.strikesCount}X
                      </div>
                    </div>

                    {activeMatch.scoringMode === 'FRAME_BY_FRAME' ? (
                      <FrameScorecardGrid
                        frames={framesByParticipant[p.id] ?? createEmptyFrames()}
                        onChange={(next) =>
                          setFramesByParticipant((prev) => ({ ...prev, [p.id]: next }))
                        }
                        disabled={locked}
                      />
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                            Total Score (0–300)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={300}
                            disabled={locked}
                            value={quickScoresByParticipant[p.id]?.finalScore ?? p.finalScore}
                            onChange={(e) =>
                              setQuickScoresByParticipant((prev) => ({
                                ...prev,
                                [p.id]: {
                                  finalScore: Number.parseInt(e.target.value, 10) || 0,
                                  strikesCount: prev[p.id]?.strikesCount ?? p.strikesCount,
                                },
                              }))
                            }
                            className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                            Total Strikes (0–12)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={12}
                            disabled={locked}
                            value={quickScoresByParticipant[p.id]?.strikesCount ?? p.strikesCount}
                            onChange={(e) =>
                              setQuickScoresByParticipant((prev) => ({
                                ...prev,
                                [p.id]: {
                                  finalScore: prev[p.id]?.finalScore ?? p.finalScore,
                                  strikesCount: Number.parseInt(e.target.value, 10) || 0,
                                },
                              }))
                            }
                            className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Offline Screen Photo Proof */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7]">
              <div className="flex items-center gap-2 text-xs text-[#555d54]">
                <Camera size={16} className="text-[#2e4b3d]" />
                <span>Offline Scoreboard Screen Photo (Anti-cheat proof)</span>
              </div>
              <div className="flex items-center gap-2">
                {offlinePhoto && (
                  <img
                    src={offlinePhoto}
                    alt="Uploaded scoreboard"
                    className="w-10 h-10 object-cover rounded border border-[#ddd]"
                  />
                )}
                {activeMatch.status !== 'COMPLETED' && (
                  <label className="secondary-button text-xs cursor-pointer">
                    Upload Screen Photo
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Action Bar */}
            {activeMatch.status === 'LIVE' && (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveScores(false)}
                  className="secondary-button"
                >
                  Save Live Progress
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveScores(true)}
                  className="primary-button"
                >
                  <ShieldCheck size={15} /> End &amp; Request Captain Confirmation
                </button>
              </div>
            )}

            {/* Dual-Captain / Opponent Confirmation Box */}
            {activeMatch.status === 'PENDING_CONFIRMATION' && (
              <div className="p-4 rounded-xl bg-[#f5f2eb] border border-[#e2d7c1] space-y-3">
                <div className="text-xs font-bold text-[#815b2c] flex items-center gap-1.5">
                  <ShieldCheck size={15} /> DUAL-CAPTAIN / OPPONENT CONFIRMATION REQUIRED
                </div>
                <p className="text-xs text-[#645d50] m-0">
                  Signed in as <strong>{user?.fullName ?? 'Captain'}</strong>. Stats and King of the
                  Alley leaderboards are committed only after opposing captain or scorekeeper approval.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={confirmOtp}
                    onChange={(e) => setConfirmOtp(e.target.value)}
                    placeholder="Opponent OTP (123456)"
                    className="px-3 py-2 text-xs rounded-lg border border-[#d9ceb8] bg-white w-44"
                  />
                  <button
                    type="button"
                    onClick={() => handleConfirmMatch(true)}
                    className="secondary-button"
                  >
                    Verify Captain OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmMatch(false)}
                    className="primary-button"
                  >
                    <CheckCircle2 size={15} /> Confirm Final Score In-App
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {storyModal && (
        <StoryCardModal
          matchId={storyModal.matchId}
          participantId={storyModal.participantId}
          playerName={storyModal.playerName}
          score={storyModal.score}
          onClose={() => setStoryModal(null)}
        />
      )}
    </div>
  )
}
