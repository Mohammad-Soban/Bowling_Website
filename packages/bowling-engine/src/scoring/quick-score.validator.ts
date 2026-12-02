export type QuickScore = {
  totalScore: number
  strikes: number
}

const MAX_SCORE = 300
const MAX_STRIKES = 12

export function validateQuickScore(input: QuickScore): QuickScore {
  if (!Number.isInteger(input.totalScore) || input.totalScore < 0 || input.totalScore > MAX_SCORE) {
    throw new RangeError(`Total score must be an integer between 0 and ${MAX_SCORE}.`)
  }
  if (!Number.isInteger(input.strikes) || input.strikes < 0 || input.strikes > MAX_STRIKES) {
    throw new RangeError(`Strike count must be an integer between 0 and ${MAX_STRIKES}.`)
  }
  if (input.totalScore === 300 && input.strikes !== 12) {
    throw new RangeError('A perfect 300 game requires exactly 12 strikes.')
  }
  return input
}
