export type RoundRobinPairing = {
  round: number
  homeTeamId: string
  awayTeamId: string
}

/**
 * Generates deterministic Round-Robin pairings using the circle method.
 * If an odd number of teams is supplied, a BYE slot is handled internally.
 */
export function generateRoundRobinSchedule(teamIds: string[]): RoundRobinPairing[] {
  if (teamIds.length < 2) return []

  const teams: (string | null)[] = [...teamIds]
  if (teams.length % 2 !== 0) {
    teams.push(null)
  }

  const n = teams.length
  const rounds = n - 1
  const pairings: RoundRobinPairing[] = []

  const fixed = teams[0]
  const rotating = teams.slice(1)

  for (let round = 1; round <= rounds; round += 1) {
    const circle = [fixed, ...rotating]
    for (let i = 0; i < n / 2; i += 1) {
      const home = circle[i]
      const away = circle[n - 1 - i]
      if (home !== null && away !== null) {
        pairings.push({ round, homeTeamId: home, awayTeamId: away })
      }
    }
    const last = rotating.pop()
    if (last !== undefined) {
      rotating.unshift(last)
    }
  }

  return pairings
}
