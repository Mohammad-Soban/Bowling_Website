'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRightLeft, Award, Plus, RefreshCw, ShieldAlert, Trophy, UserCheck } from 'lucide-react'
import type { BowlingAlleyDTO } from '@repo/shared-types'
import { apiRequest } from '@/lib/api-client'

interface StandingRow {
  rank: number
  teamId: string
  teamName: string
  groupName: string | null
  isEliminated: boolean
  cumulativeScore: number
  latestRoundScore: number
  totalAdjustments: number
  roundRecords: {
    roundNumber: number
    roundScore: number
    penaltyOrBonusPoints: number
    adjustmentReason: string | null
  }[]
}

interface TournamentView {
  id: string
  title: string
  alleyId: string
  alleyName?: string
  alleyCity?: string
  scorekeeperName?: string | null
  format: 'ROUND_ROBIN' | 'GROUP_STAGE'
  convertedToRrAtRound: number | null
  isCumulativeScoring: boolean
  currentRound: number
  status: string
  totalStrikes?: number
  teams: { id: string; teamName: string; groupName: string | null; isEliminated: boolean }[]
  standings: StandingRow[]
  pairings: { round: number; homeTeamId: string; awayTeamId: string }[]
}

export function TournamentsFeature() {
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Create tournament form
  const [title, setTitle] = useState('')
  const [alleyId, setAlleyId] = useState('alley-strike-zone')
  const [format, setFormat] = useState<'ROUND_ROBIN' | 'GROUP_STAGE'>('GROUP_STAGE')
  const [isCumulativeScoring, setIsCumulativeScoring] = useState(true)
  const [teamNamesText, setTeamNamesText] = useState(
    'Bengaluru Strikers, Pin Pals, Midnight Rollers, The Spare Parts',
  )

  // Organizer score & adjustment controls
  const [targetTeamId, setTargetTeamId] = useState('')
  const [roundScoreInput, setRoundScoreInput] = useState('345')
  const [adjustPointsInput, setAdjustPointsInput] = useState('10')
  const [adjustReason, setAdjustReason] = useState('Clean frame bonus')
  const [advanceTopN, setAdvanceTopN] = useState('2')

  const { data: tournaments = [] } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => apiRequest<TournamentView[]>('/api/v1/tournaments', { skipAuth: true }),
  })

  const { data: alleys = [] } = useQuery({
    queryKey: ['alleys-all'],
    queryFn: () => apiRequest<BowlingAlleyDTO[]>('/api/v1/alleys', { skipAuth: true }),
  })

  const active = tournaments.find((t) => t.id === selectedId) ?? tournaments[0] ?? null
  const effectiveTeamId = targetTeamId || active?.teams[0]?.id || ''

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['tournaments'] })
  }

  async function handleCreateTournament(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    try {
      const teamList = teamNamesText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
        .map((teamName) => ({ teamName }))

      const created = await apiRequest<TournamentView>('/api/v1/tournaments', {
        method: 'POST',
        body: JSON.stringify({
          title,
          alleyId,
          format,
          isCumulativeScoring,
          teams: teamList,
        }),
      })
      setCreateOpen(false)
      setTitle('')
      setSelectedId(created.id)
      await refresh()
      setFeedback(`Tournament "${created.title}" created!`)
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to create tournament.')
    }
  }

  async function handleRecordRoundScore() {
    if (!active || !effectiveTeamId) return
    setFeedback(null)
    try {
      await apiRequest(`/api/v1/tournaments/${active.id}/round-scores`, {
        method: 'POST',
        body: JSON.stringify({
          tournamentTeamId: effectiveTeamId,
          roundNumber: active.currentRound,
          roundScore: Number.parseInt(roundScoreInput, 10) || 0,
        }),
      })
      await refresh()
      setFeedback(`Round ${active.currentRound} score recorded.`)
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save round score.')
    }
  }

  async function handleAdjustPoints() {
    if (!active || !effectiveTeamId) return
    setFeedback(null)
    try {
      await apiRequest(`/api/v1/tournaments/${active.id}/adjust-points`, {
        method: 'POST',
        body: JSON.stringify({
          tournamentTeamId: effectiveTeamId,
          roundNumber: active.currentRound,
          penaltyOrBonusPoints: Number.parseInt(adjustPointsInput, 10) || 0,
          adjustmentReason: adjustReason,
        }),
      })
      await refresh()
      setFeedback('Bonus/penalty adjustment logged with audit reason.')
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Adjustment failed.')
    }
  }

  async function handleConvertFormat() {
    if (!active) return
    await apiRequest(`/api/v1/tournaments/${active.id}/convert-format`, {
      method: 'POST',
      body: JSON.stringify({ atRound: active.currentRound }),
    })
    await refresh()
    setFeedback(`Converted to Round Robin at Round ${active.currentRound}.`)
  }

  async function handleToggleScoringMode() {
    if (!active) return
    await apiRequest(`/api/v1/tournaments/${active.id}/scoring-mode`, {
      method: 'PATCH',
      body: JSON.stringify({ isCumulativeScoring: !active.isCumulativeScoring }),
    })
    await refresh()
  }

  async function handleAdvanceRound(markAsFinal: boolean) {
    if (!active) return
    await apiRequest(`/api/v1/tournaments/${active.id}/advance-round`, {
      method: 'POST',
      body: JSON.stringify({
        advanceTopN: markAsFinal ? undefined : Number.parseInt(advanceTopN, 10) || undefined,
        markAsFinal,
      }),
    })
    await refresh()
    setFeedback(
      markAsFinal ? 'Tournament finalized & Winner Award granted!' : 'Advanced to next round!',
    )
  }

  const maxRounds = active
    ? Math.max(
        active.currentRound,
        ...active.standings.flatMap((s) => s.roundRecords.map((r) => r.roundNumber)),
        1,
      )
    : 1

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> BRACKETS &amp; STANDINGS ENGINE
          </div>
          <h1>
            Tournaments<span className="heading-period">.</span>
          </h1>
          <p>
            Round Robin &amp; Group Stages with format conversion, cumulative/reset scoring, and
            organizer point audit logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen((v) => !v)}
          className="primary-button"
        >
          <Plus size={16} /> {createOpen ? 'Close Form' : 'Create Tournament'}
        </button>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {createOpen && (
        <form onSubmit={handleCreateTournament} className="panel p-5 space-y-3">
          <div className="section-kicker">NEW TOURNAMENT SETUP</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tournament Title (e.g. Koramangala Classic)"
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <select
              value={alleyId}
              onChange={(e) => setAlleyId(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            >
              {alleys.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.city})
                </option>
              ))}
            </select>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'ROUND_ROBIN' | 'GROUP_STAGE')}
              className="px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            >
              <option value="GROUP_STAGE">Group Stage (Convertible to RR)</option>
              <option value="ROUND_ROBIN">Round Robin</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#555d54] mb-1">
              Team Names (comma-separated)
            </label>
            <input
              required
              value={teamNamesText}
              onChange={(e) => setTeamNamesText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#26392f]">
              <input
                type="checkbox"
                checked={isCumulativeScoring}
                onChange={(e) => setIsCumulativeScoring(e.target.checked)}
              />
              Cumulative Score Carry-Over (uncheck to reset to 0 per round)
            </label>
            <button type="submit" className="primary-button">
              Launch Tournament
            </button>
          </div>
        </form>
      )}

      {/* Tournament Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {tournaments.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSelectedId(t.id)
              setTargetTeamId('')
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
              active?.id === t.id
                ? 'bg-[#2e4b3d] text-white border-[#2e4b3d]'
                : 'bg-white text-[#3c433b] border-[#e9eae5]'
            }`}
          >
            {t.title} · <span className="opacity-80">{t.status}</span>
          </button>
        ))}
      </div>

      {active && (
        <div className="space-y-4">
          {/* Tournament Insights Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="panel p-3.5">
              <div className="text-[10px] font-bold text-[#858a83]">FORMAT</div>
              <div className="text-sm font-bold text-[#26392f] mt-1">
                {active.format.replace('_', ' ')}
              </div>
              {active.convertedToRrAtRound && (
                <small className="text-[10px] text-[#64846b]">
                  Converted at Round {active.convertedToRrAtRound}
                </small>
              )}
            </div>
            <div className="panel p-3.5">
              <div className="text-[10px] font-bold text-[#858a83]">ACTIVE ROUND</div>
              <div className="text-sm font-bold text-[#26392f] mt-1">
                Round {active.currentRound} · {active.status}
              </div>
              <small className="text-[10px] text-[#858a83]">
                {active.isCumulativeScoring ? 'Cumulative carry-over' : 'Reset to 0 per round'}
              </small>
            </div>
            <div className="panel p-3.5">
              <div className="text-[10px] font-bold text-[#858a83]">VENUE &amp; OFFICIAL</div>
              <div className="text-sm font-bold text-[#26392f] mt-1">{active.alleyName}</div>
              <small className="text-[10px] text-[#858a83] inline-flex items-center gap-1">
                <UserCheck size={11} /> {active.scorekeeperName ?? 'Organizer Managed'}
              </small>
            </div>
            <div className="panel p-3.5">
              <div className="text-[10px] font-bold text-[#858a83]">TEAMS / STRIKES</div>
              <div className="text-sm font-bold text-[#26392f] mt-1">
                {active.teams.length} Teams · {active.totalStrikes ?? 0}X
              </div>
              <small className="text-[10px] text-[#858a83]">
                {active.pairings.length} scheduled pairings
              </small>
            </div>
          </div>

          {/* Unified Standings Table */}
          <section className="panel p-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="section-kicker">UNIFIED STANDINGS TABLE</div>
                <h2 className="text-base font-bold text-[#26392f] m-0 mt-0.5">{active.title}</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleToggleScoringMode}
                  className="secondary-button text-[11px]"
                >
                  <RefreshCw size={13} />{' '}
                  {active.isCumulativeScoring ? 'Switch to Round Reset' : 'Switch to Cumulative'}
                </button>
                {active.format === 'GROUP_STAGE' && (
                  <button
                    type="button"
                    onClick={handleConvertFormat}
                    className="secondary-button text-[11px]"
                  >
                    <ArrowRightLeft size={13} /> Convert to Round Robin
                  </button>
                )}
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#ecece7] text-[10px] text-[#858a83] uppercase">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2 pr-3">Group</th>
                  {Array.from({ length: maxRounds }, (_, idx) => (
                    <th key={idx} className="py-2 px-2 text-right">
                      R{idx + 1}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-right">Bonus/Pen</th>
                  <th className="py-2 pl-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f2ee]">
                {active.standings.map((row) => {
                  const reasons = row.roundRecords
                    .filter((r) => r.adjustmentReason)
                    .map((r) => `R${r.roundNumber}: ${r.adjustmentReason}`)
                    .join(' | ')
                  return (
                    <tr
                      key={row.teamId}
                      className={row.isEliminated ? 'opacity-50 bg-[#faf9f7]' : ''}
                    >
                      <td className="py-2.5 pr-3 font-extrabold text-[#2e4b3d]">#{row.rank}</td>
                      <td className="py-2.5 pr-3 font-bold text-[#26392f]">
                        {row.teamName}
                        {row.isEliminated && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#f6e8e6] text-[#b84238]">
                            Eliminated
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-[#858a83]">{row.groupName ?? 'Open'}</td>
                      {Array.from({ length: maxRounds }, (_, idx) => {
                        const rec = row.roundRecords.find((r) => r.roundNumber === idx + 1)
                        return (
                          <td key={idx} className="py-2.5 px-2 text-right font-medium">
                            {rec ? rec.roundScore : '—'}
                          </td>
                        )
                      })}
                      <td className="py-2.5 px-2 text-right" title={reasons || 'No adjustments'}>
                        {row.totalAdjustments !== 0 ? (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold ${
                              row.totalAdjustments > 0
                                ? 'bg-[#edf3ed] text-[#3f6a46]'
                                : 'bg-[#f8e7e5] text-[#b84238]'
                            }`}
                          >
                            {row.totalAdjustments > 0
                              ? `+${row.totalAdjustments}`
                              : row.totalAdjustments}
                            {reasons && <ShieldAlert size={11} />}
                          </span>
                        ) : (
                          '0'
                        )}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-extrabold text-sm text-[#2e4b3d]">
                        {active.isCumulativeScoring ? row.cumulativeScore : row.latestRoundScore}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>

          {/* Organizer Controls */}
          {active.status !== 'COMPLETED' && (
            <section className="panel p-4 space-y-4">
              <div className="section-kicker">ORGANIZER CONTROLS (ROUND {active.currentRound})</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-2">
                  <div className="text-xs font-bold text-[#26392f]">1. Record Round Score</div>
                  <select
                    value={effectiveTeamId}
                    onChange={(e) => setTargetTeamId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                  >
                    {active.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={roundScoreInput}
                      onChange={(e) => setRoundScoreInput(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleRecordRoundScore}
                      className="primary-button text-xs"
                    >
                      Save Score
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-2">
                  <div className="text-xs font-bold text-[#26392f]">
                    2. Award / Penalize Points
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={adjustPointsInput}
                      onChange={(e) => setAdjustPointsInput(e.target.value)}
                      placeholder="+10 or -10"
                      className="w-24 px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                    />
                    <input
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                      placeholder="Mandatory audit reason"
                      className="flex-1 px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAdjustPoints}
                    className="secondary-button w-full text-xs"
                  >
                    Apply Point Adjustment
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-2">
                  <div className="text-xs font-bold text-[#26392f]">
                    3. Advance or Finalize Round
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#858a83]">Keep top</span>
                    <input
                      type="number"
                      min={1}
                      max={active.teams.length}
                      value={advanceTopN}
                      onChange={(e) => setAdvanceTopN(e.target.value)}
                      className="w-16 px-2 py-1.5 text-xs rounded border border-[#e5e6e0] bg-white"
                    />
                    <span className="text-[11px] text-[#858a83]">teams</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdvanceRound(false)}
                      className="secondary-button flex-1 text-xs"
                    >
                      Next Round
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdvanceRound(true)}
                      className="primary-button flex-1 text-xs"
                    >
                      <Trophy size={13} /> Finalize
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {active.status === 'COMPLETED' && active.standings[0] && (
            <div className="panel p-4 bg-[#edf2ed] border-[#96b19d] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Award size={24} className="text-[#2e4b3d]" />
                <div>
                  <div className="text-xs font-bold text-[#3f6a46]">TOURNAMENT COMPLETE</div>
                  <div className="text-sm font-extrabold text-[#26392f]">
                    Champion: {active.standings[0].teamName} ({active.standings[0].cumulativeScore} pts)
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
