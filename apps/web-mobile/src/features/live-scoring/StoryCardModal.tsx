'use client'

import { Download, Share2, X } from 'lucide-react'
import { getApiBaseUrl } from '@/lib/api-client'
import { useNativeShare } from '@/hooks/useNativeShare'

export function StoryCardModal({
  matchId,
  participantId,
  playerName,
  score,
  onClose,
}: {
  matchId: string
  participantId?: string
  playerName: string
  score: number
  onClose: () => void
}) {
  const { shareStory, statusMessage } = useNativeShare()
  const cardUrl = `${getApiBaseUrl()}/api/v1/matches/${matchId}/story-card${
    participantId ? `?participantId=${encodeURIComponent(participantId)}` : ''
  }`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141f18]/75 p-4">
      <div className="panel w-full max-w-sm p-4 relative flex flex-col items-center">
        <button
          aria-label="Close story card"
          onClick={onClose}
          className="icon-button absolute top-3 right-3"
        >
          <X size={18} />
        </button>

        <div className="section-kicker mb-1">9:16 SHAREABLE MATCH STORY</div>
        <h3 className="text-sm font-bold text-[#26392f] m-0 mb-3">
          {playerName} · {score} pts
        </h3>

        <div className="w-60 aspect-[9/16] rounded-xl overflow-hidden border border-[#e5e6e0] bg-[#1e3127] shadow-md">
          <img
            src={cardUrl}
            alt={`Match story card for ${playerName}`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex gap-2 w-full mt-4">
          <a
            href={cardUrl}
            download={`rollcall-story-${matchId.slice(0, 8)}.svg`}
            className="secondary-button flex-1"
          >
            <Download size={14} /> Download 9:16
          </a>
          <button
            type="button"
            onClick={() =>
              shareStory(
                `Rollcall Match Score: ${score}`,
                `${playerName} bowled ${score} on Rollcall!`,
                cardUrl,
              )
            }
            className="primary-button flex-1"
          >
            <Share2 size={14} /> Share Story
          </button>
        </div>

        {statusMessage && (
          <p className="text-[11px] font-semibold text-[#2e4b3d] mt-2 mb-0">{statusMessage}</p>
        )}
      </div>
    </div>
  )
}
