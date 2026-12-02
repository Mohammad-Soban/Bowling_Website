export interface TeamRoundRecord {
  roundNumber: number
  roundScore: number
  penaltyOrBonusPoints: number
  adjustmentReason: string | null
}

export interface TeamStandingInput {
  teamId: string
  teamName: string
  groupName: string | null
  isEliminated: boolean
  roundRecords: TeamRoundRecord[]
}

export interface ComputedStandingRow {
  rank: number
  teamId: string
  teamName: string
  groupName: string | null
  isEliminated: boolean
  cumulativeScore: number
  latestRoundScore: number
  totalAdjustments: number
  roundRecords: TeamRoundRecord[]
}

export function computeTournamentStandings(
  teams: TeamStandingInput[],
  isCumulativeScoring: boolean,
  currentRound: number,
): ComputedStandingRow[] {
  const rows = teams.map((team) => {
    const sortedRounds = [...team.roundRecords].sort((a, b) => a.roundNumber - b.roundNumber)
    const cumulativeScore = sortedRounds.reduce(
      (sum, rec) => sum + rec.roundScore + rec.penaltyOrBonusPoints,
      0,
    )
    const totalAdjustments = sortedRounds.reduce((sum, rec) => sum + rec.penaltyOrBonusPoints, 0)
    const activeRecord =
      sortedRounds.find((r) => r.roundNumber === currentRound) ??
      sortedRounds[sortedRounds.length - 1]
    const latestRoundScore = activeRecord
      ? activeRecord.roundScore + activeRecord.penaltyOrBonusPoints
      : 0

    return {
      rank: 0,
      teamId: team.teamId,
      teamName: team.teamName,
      groupName: team.groupName,
      isEliminated: team.isEliminated,
      cumulativeScore,
      latestRoundScore,
      totalAdjustments,
      roundRecords: sortedRounds,
    }
  })

  rows.sort((a, b) => {
    if (a.isEliminated !== b.isEliminated) return a.isEliminated ? 1 : -1
    const primaryA = isCumulativeScoring ? a.cumulativeScore : a.latestRoundScore
    const primaryB = isCumulativeScoring ? b.cumulativeScore : b.latestRoundScore
    if (primaryB !== primaryA) return primaryB - primaryA
    if (b.cumulativeScore !== a.cumulativeScore) return b.cumulativeScore - a.cumulativeScore
    return a.teamName.localeCompare(b.teamName)
  })

  return rows.map((row, index) => ({ ...row, rank: index + 1 }))
}
