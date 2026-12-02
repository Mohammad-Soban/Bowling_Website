'use client'

import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

export function AdSlotWrapper({ slotLabel = 'Google AdSense / Meta Network' }: { slotLabel?: string }) {
  const { user } = useAuth()

  // Automatically hide ads for Rollcall Plus members
  if (user?.isPlusMember) {
    return null
  }

  return (
    <aside
      aria-label="Advertisement"
      className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#f9f8f4] border-[#e7e5dc]"
    >
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#eceae1] text-[#7a786e]">
          Ad
        </span>
        <div>
          <p className="text-xs font-semibold text-[#3c433b] m-0">
            {slotLabel} · Upgrade your bowling gear with 15% off pro wrist guards
          </p>
          <p className="text-[11px] text-[#8a8e86] m-0">
            Go ad-free + unlock deep frame analytics with Rollcall Plus
          </p>
        </div>
      </div>
      <Link href="/profile/stats" className="secondary-button text-[11px] py-1 px-2.5">
        <Sparkles size={13} /> ₹100 / 3M Ad-Free
      </Link>
    </aside>
  )
}
