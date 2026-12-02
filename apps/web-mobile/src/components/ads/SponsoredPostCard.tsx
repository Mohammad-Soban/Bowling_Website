'use client'

import Link from 'next/link'
import { Megaphone, ArrowRight } from 'lucide-react'

export function SponsoredPostCard({
  authorName,
  content,
  likesCount,
  onLike,
}: {
  authorName: string
  content: string
  likesCount: number
  onLike?: () => void
}) {
  return (
    <article className="panel p-4 bg-[#faf7ef] border-[#ebe2ce]">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#e9d3bd] text-[#62402d] grid place-items-center text-xs font-bold">
            RC
          </div>
          <div>
            <p className="text-xs font-bold text-[#2f3c32] m-0">{authorName}</p>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8a6740]">
              <Megaphone size={11} /> Sponsored / Paid Advertisement
            </span>
          </div>
        </div>
        <Link href="/book/organizers" className="secondary-button text-[11px]">
          Hire Official <ArrowRight size={12} />
        </Link>
      </div>
      <p className="text-xs text-[#4a5149] leading-relaxed my-2">{content}</p>
      <div className="flex items-center justify-between text-[11px] text-[#858a83] pt-2 border-t border-[#efe7d6]">
        <span>Rollcall Partner Services</span>
        {onLike && (
          <button
            onClick={onLike}
            className="text-xs font-semibold text-[#5b715f] bg-transparent border-0 cursor-pointer"
          >
            ♥ {likesCount}
          </button>
        )}
      </div>
    </article>
  )
}
