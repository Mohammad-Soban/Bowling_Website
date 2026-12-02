'use client'

import Link from 'next/link'
import { use } from 'react'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'

const guideMap: Record<
  string,
  { title: string; subtitle: string; steps: string[] }
> = {
  'how-to-host-a-tournament': {
    title: 'How to Host a Tournament',
    subtitle: 'Run Round Robin or Group Stages with transparent organizer audit logs.',
    steps: [
      'Open Scores → Tournaments and click Create Tournament.',
      'Select your partnered bowling alley and choose Group Stage or Round Robin.',
      'Choose Cumulative Carry-Over or Per-Round Zero Reset scoring.',
      'Use Organizer Controls to log round scores, apply bonus/penalty points with a mandatory reason, or convert Group Stage to Round Robin after any round.',
    ],
  },
  'how-to-score-live': {
    title: 'How to Score Live',
    subtitle: 'Log verified 10-frame games with GPS Venue Shield & Dual-Captain OTP.',
    steps: [
      'Stand inside the alley (within 150m) and tap Use Device GPS or Check-in at Alley.',
      'Select a Squad or enter players with 3-letter abbreviations.',
      'Enter roll-by-roll pins in Mode A (10-Frame) or quick totals in Mode B.',
      'Request Dual-Captain Confirmation so your opposing captain approves the final score before lifetime stats update.',
    ],
  },
  'how-to-scan-score-screen': {
    title: 'How to Scan the Score Screen at Match End',
    subtitle: 'Attach overhead scoreboard proof for league audits & King of the Alley.',
    steps: [
      'At frame 10 completion, tap Upload Screen Photo inside the Live Match card.',
      'Ensure all player abbreviations and frame totals on the alley monitor are legible.',
      'Submit for captain confirmation to lock stats and earn your 9:16 Shareable Story Card.',
    ],
  },
}

export default function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const guide = guideMap[slug] ?? guideMap['how-to-score-live']

  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/network/community" className="secondary-button text-xs">
        <ArrowLeft size={14} /> Back to Community
      </Link>

      <article className="panel p-6 space-y-4">
        <div className="section-kicker">ROLLCALL INTERACTIVE TUTORIAL</div>
        <h1 className="text-2xl font-bold text-[#26392f] m-0">{guide.title}</h1>
        <p className="text-xs text-[#858a83] m-0">{guide.subtitle}</p>

        <ol className="space-y-3 pl-0 list-none">
          {guide.steps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] text-xs text-[#26392f]"
            >
              <CheckCircle2 size={16} className="text-[#2e4b3d] shrink-0 mt-0.5" />
              <span>
                <strong>Step {idx + 1}:</strong> {step}
              </span>
            </li>
          ))}
        </ol>
      </article>
    </div>
  )
}
