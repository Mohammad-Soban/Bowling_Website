'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, MapPin, Play, Sparkles } from 'lucide-react'

export function StrikeHeroShowcase({
  alleyCount = 24,
  startingPrice = 280,
}: {
  alleyCount?: number
  startingPrice?: number
}) {
  const [phase, setPhase] = useState<'approach' | 'roll' | 'strike'>('strike')

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('roll'), 500)
    const t2 = setTimeout(() => setPhase('strike'), 1400)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  function replayStrike() {
    setPhase('approach')
    setTimeout(() => setPhase('roll'), 250)
    setTimeout(() => setPhase('strike'), 1150)
  }

  return (
    <section
      aria-label="Bowling strike showcase"
      className="relative overflow-hidden rounded-[14px] min-h-[270px] flex flex-col md:flex-row items-center justify-between gap-6 p-6 md:p-8 text-white shadow-lg"
      style={{
        background:
          "linear-gradient(95deg, rgba(19, 31, 24, 0.94) 0%, rgba(19, 31, 24, 0.80) 45%, rgba(19, 31, 24, 0.35) 100%), url('/bowling-hero.png') center 54% / cover no-repeat",
      }}
    >
      <div className="relative z-10 max-w-md">
        <div className="inline-flex items-center gap-1.5 text-[#e6be8b] text-[10px] font-bold tracking-widest uppercase">
          <Sparkles size={13} /> YOUR NEXT GAME STARTS HERE
        </div>
        <h2 className="mt-3 mb-2 text-3xl md:text-4xl font-semibold tracking-tight leading-[1.06]">
          Good games
          <br />
          start <em className="text-[#ecc18d] font-serif font-normal">somewhere.</em>
        </h2>
        <p className="text-xs md:text-sm text-[#e0e3df] leading-relaxed mb-4">
          Find your lane, verify scores via GPS, run Round-Robin brackets, and split UPI bills
          with your squad.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/book/alleys"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-white text-[#27382d] text-xs font-bold no-underline hover:bg-[#f1e4d0] transition"
          >
            Book a Lane <ArrowRight size={14} />
          </Link>
          <Link
            href="/scores/live"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#c67d4b] text-white text-xs font-bold no-underline hover:bg-[#b56d3d] transition"
          >
            Start Live Match <ArrowRight size={14} />
          </Link>
        </div>
        <div className="mt-4 flex items-center gap-3 text-[11px] text-[#e3e4df]">
          <span className="inline-flex items-center gap-1">
            <MapPin size={13} /> {alleyCount} partner lanes ready
          </span>
          <span className="opacity-50">|</span>
          <span>Happy Hours from ₹{startingPrice} / hr</span>
        </div>
      </div>

      {/* Interactive 3D-Perspective Lane & Glassmorphic STRIKE! X Card */}
      <div className="relative z-10 w-full md:w-[320px] rounded-xl border border-white/20 bg-white/10 backdrop-blur-md p-4">
        <div className="flex items-center justify-between text-[10px] text-[#e6be8b] font-bold tracking-wider uppercase mb-2">
          <span>3D LANE SIMULATION</span>
          <button
            type="button"
            onClick={replayStrike}
            className="inline-flex items-center gap-1 text-[10px] text-white/90 bg-white/10 hover:bg-white/20 border-0 rounded px-2 py-0.5 cursor-pointer"
          >
            <Play size={10} /> Replay Shot
          </button>
        </div>

        {/* Perspective Bowling Lane SVG */}
        <div className="relative h-28 rounded-lg bg-[#16221b]/80 border border-white/10 overflow-hidden flex items-center justify-center">
          <svg viewBox="0 0 280 100" className="w-full h-full">
            <polygon points="85,12 195,12 245,98 35,98" fill="#d9b98c" fillOpacity="0.22" />
            <line x1="140" y1="12" x2="140" y2="98" stroke="#e6be8b" strokeOpacity="0.25" strokeDasharray="4 4" />
            {/* 10 Pins Triangle */}
            {[
              [140, 26],
              [133, 21],
              [147, 21],
              [126, 16],
              [140, 16],
              [154, 16],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={phase === 'strike' ? cx + (idx % 2 === 0 ? -18 : 18) : cx}
                cy={phase === 'strike' ? cy - 6 : cy}
                r="3.2"
                fill="#ffffff"
                opacity={phase === 'strike' ? 0.45 : 0.95}
                style={{ transition: 'all 0.45s ease-out' }}
              />
            ))}
            {/* Spinning Bowling Ball */}
            <g
              style={{
                transform:
                  phase === 'approach'
                    ? 'translate(0px, 34px)'
                    : phase === 'roll'
                      ? 'translate(4px, 0px)'
                      : 'translate(2px, -22px)',
                transition: 'transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="140" cy="58" r="11" fill="#c67d4b" stroke="#f5d3a7" strokeWidth="1.5" />
              <circle cx="137" cy="54" r="1.5" fill="#18241d" />
              <circle cx="142" cy="53" r="1.5" fill="#18241d" />
              <circle cx="141" cy="58" r="1.5" fill="#18241d" />
            </g>
          </svg>

          {phase === 'strike' && (
            <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-md bg-[#2e4b3d]/95 border border-[#e6be8b]/60 text-xs font-extrabold tracking-wide text-[#f6d9a8] shadow">
              STRIKE! X
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-black/25 py-1.5 px-2">
            <div className="text-[9px] text-white/65">REV RATE</div>
            <div className="text-xs font-bold text-white">385 RPM</div>
          </div>
          <div className="rounded-lg bg-black/25 py-1.5 px-2">
            <div className="text-[9px] text-white/65">POCKET</div>
            <div className="text-xs font-bold text-[#e6be8b]">1–3 Hit</div>
          </div>
          <div className="rounded-lg bg-black/25 py-1.5 px-2">
            <div className="text-[9px] text-white/65">FRAME</div>
            <div className="text-xs font-bold text-white">+30 Pts</div>
          </div>
        </div>
      </div>
    </section>
  )
}
