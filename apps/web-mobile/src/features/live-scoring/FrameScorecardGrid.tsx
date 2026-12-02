'use client'

import { useMemo } from 'react'
import { summarizeGameFrames, type Frame } from '@repo/bowling-engine'

interface FrameScorecardGridProps {
  frames: Frame[]
  onChange: (nextFrames: Frame[]) => void
  disabled?: boolean
}

export function FrameScorecardGrid({ frames, onChange, disabled }: FrameScorecardGridProps) {
  const safeFrames: Frame[] = useMemo(() => {
    if (frames.length === 10) return frames
    return Array.from({ length: 10 }, (_, idx) => frames[idx] ?? { firstRoll: 0, secondRoll: 0 })
  }, [frames])

  const evaluation = useMemo(() => {
    try {
      return { summary: summarizeGameFrames(safeFrames), error: null }
    } catch (err) {
      return {
        summary: null,
        error: err instanceof Error ? err.message : 'Check pin counts',
      }
    }
  }, [safeFrames])

  function updateRoll(
    frameIdx: number,
    field: 'firstRoll' | 'secondRoll' | 'thirdRoll',
    rawValue: string,
  ) {
    const parsed = rawValue === '' ? undefined : Math.max(0, Math.min(10, Number.parseInt(rawValue, 10) || 0))
    const next = safeFrames.map((f, idx) => {
      if (idx !== frameIdx) return f
      const updated: Frame = { ...f }
      if (field === 'firstRoll') {
        updated.firstRoll = parsed ?? 0
        if (frameIdx < 9 && updated.firstRoll === 10) {
          updated.secondRoll = undefined
        } else if (frameIdx < 9 && updated.secondRoll === undefined) {
          updated.secondRoll = 0
        }
      } else if (field === 'secondRoll') {
        updated.secondRoll = parsed
      } else {
        updated.thirdRoll = parsed
      }
      return updated
    })
    onChange(next)
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
        {safeFrames.map((frame, idx) => {
          const isTenth = idx === 9
          const result = evaluation.summary?.frames[idx]
          const isStrike = !isTenth && frame.firstRoll === 10
          const showThird =
            isTenth &&
            (frame.firstRoll === 10 || frame.firstRoll + (frame.secondRoll ?? 0) === 10)

          return (
            <div
              key={idx}
              className="rounded-lg border border-[#e6e7e1] bg-[#fafaf8] p-1.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-[10px] font-bold text-[#858a83] mb-1">
                <span>F{idx + 1}</span>
                <span className="text-[#2e4b3d]">{result?.notation ?? '-'}</span>
              </div>

              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={10}
                  disabled={disabled}
                  aria-label={`Frame ${idx + 1} roll 1`}
                  value={frame.firstRoll}
                  onChange={(e) => updateRoll(idx, 'firstRoll', e.target.value)}
                  className="w-full text-center text-xs font-bold py-1 rounded border border-[#e0e1db] bg-white"
                />
                {!isStrike && (
                  <input
                    type="number"
                    min={0}
                    max={isTenth ? 10 : Math.max(0, 10 - frame.firstRoll)}
                    disabled={disabled}
                    aria-label={`Frame ${idx + 1} roll 2`}
                    value={frame.secondRoll ?? 0}
                    onChange={(e) => updateRoll(idx, 'secondRoll', e.target.value)}
                    className="w-full text-center text-xs font-bold py-1 rounded border border-[#e0e1db] bg-white"
                  />
                )}
                {showThird && (
                  <input
                    type="number"
                    min={0}
                    max={10}
                    disabled={disabled}
                    aria-label="Frame 10 roll 3"
                    value={frame.thirdRoll ?? 0}
                    onChange={(e) => updateRoll(idx, 'thirdRoll', e.target.value)}
                    className="w-full text-center text-xs font-bold py-1 rounded border border-[#e0e1db] bg-white"
                  />
                )}
              </div>

              <div className="mt-1.5 text-center text-xs font-extrabold text-[#26392f]">
                {result?.cumulativeScore ?? '—'}
              </div>
            </div>
          )
        })}
      </div>

      {evaluation.error ? (
        <p className="text-[11px] font-semibold text-[#b84238] m-0">{evaluation.error}</p>
      ) : (
        <div className="flex flex-wrap gap-3 text-xs text-[#555d54]">
          <span>
            Live Total: <strong className="text-[#2e4b3d]">{evaluation.summary?.totalScore ?? 0}</strong>
          </span>
          <span>Strikes: <strong>{evaluation.summary?.strikesCount ?? 0}</strong></span>
          <span>Spares: <strong>{evaluation.summary?.sparesCount ?? 0}</strong></span>
        </div>
      )}
    </div>
  )
}
