export type GroupAssignment = {
  teamId: string
  groupName: string
}

export function assignTeamsToGroups(teamIds: string[], groupCount = 2): GroupAssignment[] {
  const safeGroups = Math.max(1, Math.min(groupCount, Math.max(1, teamIds.length)))
  const labels = Array.from({ length: safeGroups }, (_, i) => `Group ${String.fromCharCode(65 + i)}`)
  return teamIds.map((teamId, index) => ({
    teamId,
    groupName: labels[index % safeGroups],
  }))
}

export function selectAdvancingTeams<T extends { id: string; cumulativeScore: number }>(
  teams: T[],
  advanceCount: number,
): { advancingIds: string[]; eliminatedIds: string[] } {
  const sorted = [...teams].sort((a, b) => b.cumulativeScore - a.cumulativeScore)
  const cutoff = Math.max(1, Math.min(advanceCount, sorted.length))
  return {
    advancingIds: sorted.slice(0, cutoff).map((t) => t.id),
    eliminatedIds: sorted.slice(cutoff).map((t) => t.id),
  }
}
