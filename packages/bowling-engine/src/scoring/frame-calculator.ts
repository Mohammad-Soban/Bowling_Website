export type Frame = {
  firstRoll: number
  secondRoll?: number
  thirdRoll?: number
}

export type FrameResult = {
  frame: number
  rolls: number[]
  frameScore: number | null
  cumulativeScore: number | null
  notation: string
}

export type FrameSummary = {
  frames: FrameResult[]
  totalScore: number
  strikesCount: number
  sparesCount: number
  isComplete: boolean
}

const FRAME_COUNT = 10

function assertRoll(value: number, frameNumber: number, rollName: string) {
  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new RangeError(`${rollName} in frame ${frameNumber} must be an integer from 0 to 10.`)
  }
}

function framePins(frames: Frame[], frameIndex: number): number[] {
  const frame = frames[frameIndex]
  const rolls = [frame.firstRoll]
  if (frame.secondRoll !== undefined) rolls.push(frame.secondRoll)
  if (frame.thirdRoll !== undefined) rolls.push(frame.thirdRoll)
  return rolls
}

export function validateFrames(frames: Frame[]): void {
  if (frames.length !== FRAME_COUNT) {
    throw new RangeError(`A standard bowling game must contain exactly ${FRAME_COUNT} frames.`)
  }

  frames.forEach((frame, index) => {
    const frameNumber = index + 1
    assertRoll(frame.firstRoll, frameNumber, 'First roll')
    if (index < 9) {
      if (frame.secondRoll === undefined) {
        if (frame.firstRoll !== 10) {
          throw new RangeError(`Frame ${frameNumber} needs a second roll.`)
        }
        return
      }
      assertRoll(frame.secondRoll, frameNumber, 'Second roll')
      if (frame.firstRoll !== 10 && frame.firstRoll + frame.secondRoll > 10) {
        throw new RangeError(`Pins in frame ${frameNumber} cannot exceed 10.`)
      }
      if (frame.thirdRoll !== undefined) {
        throw new RangeError(`Frame ${frameNumber} cannot have a third roll.`)
      }
      return
    }

    const rolls = framePins(frames, index)
    if (rolls.length < 2) {
      throw new RangeError('The tenth frame needs at least two rolls.')
    }
    if (rolls.length > 3) {
      throw new RangeError('The tenth frame cannot have more than three rolls.')
    }
    rolls.slice(1).forEach((roll, rollIndex) => assertRoll(roll, frameNumber, `Roll ${rollIndex + 2}`))
    if (rolls.length === 2) {
      if (rolls[0] !== 10 && rolls[0] + rolls[1] > 10) {
        throw new RangeError('Pins in the tenth frame cannot exceed 10.')
      }
      if (rolls[0] === 10 || rolls[0] + rolls[1] === 10) {
        throw new RangeError('A strike or spare in the tenth frame needs a fill ball.')
      }
    }
    if (rolls.length === 3) {
      const [first, second, third] = rolls
      if (first !== 10 && first + second !== 10) {
        throw new RangeError('The tenth frame allows a third roll only after a strike or spare.')
      }
      if (first === 10 && second !== 10 && second + third > 10) {
        throw new RangeError(
          'Pins on the final two rolls cannot exceed 10 unless the second roll is a strike.',
        )
      }
      if (first !== 10 && first + second === 10 && third > 10) {
        throw new RangeError('The fill ball cannot exceed 10 pins.')
      }
    }
  })
}

export function calculateFrameScores(frames: Frame[]): FrameResult[] {
  validateFrames(frames)
  const rolls = frames.flatMap((frame) => {
    const values = [frame.firstRoll]
    if (frame.secondRoll !== undefined) values.push(frame.secondRoll)
    if (frame.thirdRoll !== undefined) values.push(frame.thirdRoll)
    return values
  })
  const results: FrameResult[] = []
  let rollIndex = 0
  let cumulative = 0
  let scoreIsComplete = true

  for (let index = 0; index < FRAME_COUNT; index += 1) {
    const frameNumber = index + 1
    const first = rolls[rollIndex]
    const second = rolls[rollIndex + 1]
    const isStrike = first === 10 && frameNumber < 10
    const isSpare = !isStrike && first + second === 10 && frameNumber < 10
    let frameScore: number | null = null
    let notation = `${first}`

    if (frameNumber === 10) {
      const tenthRolls = framePins(frames, index)
      notation = tenthRolls
        .map((roll, rollPosition) => {
          if (roll === 10) return 'X'
          if (
            rollPosition > 0 &&
            tenthRolls[rollPosition - 1] !== 10 &&
            tenthRolls[rollPosition - 1] + roll === 10
          ) {
            return '/'
          }
          return roll === 0 ? '-' : `${roll}`
        })
        .join(' ')
      if (
        tenthRolls.length >= 2 &&
        (tenthRolls.length === 3 || (tenthRolls[0] !== 10 && tenthRolls[0] + tenthRolls[1] !== 10))
      ) {
        frameScore = tenthRolls.reduce((sum, roll) => sum + roll, 0)
      }
    } else if (isStrike) {
      notation = 'X'
      if (rollIndex + 2 < rolls.length) {
        frameScore = 10 + rolls[rollIndex + 1] + rolls[rollIndex + 2]
      }
    } else if (isSpare) {
      notation = `${first === 0 ? '-' : first} /`
      if (rollIndex + 2 < rolls.length) {
        frameScore = 10 + rolls[rollIndex + 2]
      }
    } else if (second !== undefined) {
      notation = `${first === 0 ? '-' : first} ${second === 0 ? '-' : second}`
      frameScore = first + second
    }

    if (frameScore === null) scoreIsComplete = false
    else if (scoreIsComplete) cumulative += frameScore
    results.push({
      frame: frameNumber,
      rolls: framePins(frames, index),
      frameScore,
      cumulativeScore: scoreIsComplete ? cumulative : null,
      notation,
    })
    rollIndex += isStrike ? 1 : 2
  }
  return results
}

export function summarizeGameFrames(frames: Frame[]): FrameSummary {
  const results = calculateFrameScores(frames)
  let strikesCount = 0
  let sparesCount = 0

  frames.forEach((frame, index) => {
    if (index < 9) {
      if (frame.firstRoll === 10) strikesCount += 1
      else if (frame.secondRoll !== undefined && frame.firstRoll + frame.secondRoll === 10) {
        sparesCount += 1
      }
      return
    }
    if (frame.firstRoll === 10) strikesCount += 1
    if (frame.secondRoll === 10) strikesCount += 1
    else if (frame.firstRoll !== 10 && frame.secondRoll !== undefined && frame.firstRoll + frame.secondRoll === 10) {
      sparesCount += 1
    }
    if (frame.thirdRoll === 10) strikesCount += 1
    else if (
      frame.firstRoll === 10 &&
      frame.secondRoll !== undefined &&
      frame.secondRoll !== 10 &&
      frame.thirdRoll !== undefined &&
      frame.secondRoll + frame.thirdRoll === 10
    ) {
      sparesCount += 1
    }
  })

  const last = results[results.length - 1]
  return {
    frames: results,
    totalScore: last?.cumulativeScore ?? 0,
    strikesCount,
    sparesCount,
    isComplete: last?.cumulativeScore !== null,
  }
}

export function createEmptyFrames(): Frame[] {
  return Array.from({ length: FRAME_COUNT }, () => ({ firstRoll: 0, secondRoll: 0 }))
}
