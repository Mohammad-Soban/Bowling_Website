export interface ParticipantScoreInput {
  participantId: string
  teamId: string | null
  finalScore: number
  strikesCount: number
}

export interface MvpEvaluationResult {
  winningTeamIds: string[]
  mvpParticipantIds: string[]
  teamTotals: Record<string, number>
}

export function evaluateMatchMvpAndWinners(
  participants: ParticipantScoreInput[],
): MvpEvaluationResult {
  const teamTotals: Record<string, number> = {}
  const byTeam = new Map<string, ParticipantScoreInput[]>()

  for (const p of participants) {
    const key = p.teamId ?? '__SOLO__'
    teamTotals[key] = (teamTotals[key] ?? 0) + p.finalScore
    const list = byTeam.get(key) ?? []
    list.push(p)
    byTeam.set(key, list)
  }

  const mvpParticipantIds: string[] = []
  for (const [, teamParticipants] of byTeam.entries()) {
    if (teamParticipants.length === 0) continue
    const sorted = [...teamParticipants].sort((a, b) => {
      if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore
      return b.strikesCount - a.strikesCount
    })
    const topScore = sorted[0].finalScore
    const topStrikes = sorted[0].strikesCount
    for (const candidate of sorted) {
      if (candidate.finalScore === topScore && candidate.strikesCount === topStrikes) {
        mvpParticipantIds.push(candidate.participantId)
      }
    }
  }

  const realTeamEntries = Object.entries(teamTotals).filter(([teamId]) => teamId !== '__SOLO__')
  let winningTeamIds: string[] = []
  if (realTeamEntries.length > 0) {
    const maxTeamScore = Math.max(...realTeamEntries.map(([, score]) => score))
    winningTeamIds = realTeamEntries
      .filter(([, score]) => score === maxTeamScore)
      .map(([teamId]) => teamId)
  }

  return {
    winningTeamIds,
    mvpParticipantIds,
    teamTotals,
  }
}
