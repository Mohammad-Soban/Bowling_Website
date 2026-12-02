'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { calculateBookingQuote } from '@repo/bowling-engine'
import type { BowlingAlleyDTO, LaneBookingDTO } from '@repo/shared-types'
import { Check, Crown, MapPin, QrCode, Share2, Sparkles, Ticket } from 'lucide-react'
import { apiRequest } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'

export function AlleyBookingFeature() {
  const { selectedCity } = useAuth()
  const queryClient = useQueryClient()

  const [selectedAlleyId, setSelectedAlleyId] = useState<string>('alley-strike-zone')
  const [bookingDate, setBookingDate] = useState('')
  useEffect(() => {
    setBookingDate(new Date().toISOString().slice(0, 10))
  }, [])
  const [startTime, setStartTime] = useState('14:00')
  const [durationHours, setDurationHours] = useState(1)
  const [playerCount, setPlayerCount] = useState(4)
  const [selectedLanes, setSelectedLanes] = useState<number[]>([1])
  const [addonQty, setAddonQty] = useState<Record<string, number>>({})
  const [shoeSize, setShoeSize] = useState('UK 9')
  const [isSplitPayment, setIsSplitPayment] = useState(true)
  const [splitNamesText, setSplitNamesText] = useState(
    'Arjun Kumar:9845011111, Rohan D:9845033333, Kiran K:9845022222, Ananya S:9845044444',
  )
  const [feedback, setFeedback] = useState<string | null>(null)
  const [createdBooking, setCreatedBooking] = useState<LaneBookingDTO | null>(null)

  const { data: alleys = [] } = useQuery({
    queryKey: ['alleys', selectedCity],
    queryFn: () =>
      apiRequest<BowlingAlleyDTO[]>(
        `/api/v1/alleys?city=${encodeURIComponent(selectedCity)}`,
        { skipAuth: true },
      ),
  })

  const selectedAlley = alleys.find((a) => a.id === selectedAlleyId) ?? alleys[0]

  const { data: availability } = useQuery({
    queryKey: ['lane-availability', selectedAlley?.id, bookingDate, startTime, durationHours],
    enabled: Boolean(selectedAlley?.id && bookingDate),
    queryFn: () =>
      apiRequest<{ unavailableLanes: number[] }>(
        `/api/v1/bookings/availability?alleyId=${selectedAlley!.id}&date=${bookingDate}&startTime=${startTime}&durationHours=${durationHours}`,
        { skipAuth: true },
      ),
  })

  const { data: myBookings = [] } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => apiRequest<LaneBookingDTO[]>('/api/v1/bookings/my'),
  })

  const quote = useMemo(() => {
    if (!selectedAlley) return null
    const addons = (selectedAlley.addons ?? [])
      .filter((a) => (addonQty[a.id] ?? 0) > 0)
      .map((a) => ({ unitPrice: a.price, quantity: addonQty[a.id] ?? 0 }))

    return calculateBookingQuote({
      baseHourlyRate: selectedAlley.baseHourlyRate,
      bookingDate,
      startTime,
      durationHours,
      laneCount: Math.max(1, selectedLanes.length),
      playerCount,
      isFirstTimeUser: myBookings.length === 0,
      pricingRules: (selectedAlley.pricingRules ?? []).map((r) => ({
        ruleName: r.ruleName,
        daysOfWeek: r.daysOfWeek,
        startTime: r.startTime,
        endTime: r.endTime,
        discountedHourlyRate: r.discountedHourlyRate,
        isActive: r.isActive,
      })),
      addons,
    })
  }, [selectedAlley, bookingDate, startTime, durationHours, selectedLanes, playerCount, addonQty, myBookings.length])

  function toggleLane(lane: number) {
    if (availability?.unavailableLanes.includes(lane)) return
    setSelectedLanes((prev) =>
      prev.includes(lane) ? (prev.length > 1 ? prev.filter((l) => l !== lane) : prev) : [...prev, lane],
    )
  }

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedAlley) return
    setFeedback(null)

    try {
      const selectedAddons = (selectedAlley.addons ?? [])
        .filter((a) => (addonQty[a.id] ?? 0) > 0)
        .map((a) => ({
          addonId: a.id,
          quantity: addonQty[a.id] ?? 0,
          shoeSize: a.category === 'SHOE_RENTAL' ? shoeSize : undefined,
        }))

      const res = await apiRequest<{ booking: LaneBookingDTO }>('/api/v1/bookings/lanes', {
        method: 'POST',
        body: JSON.stringify({
          alleyId: selectedAlley.id,
          bookingDate,
          startTime,
          durationHours,
          selectedLanes,
          playerCount,
          selectedAddons,
          isSplitPayment,
        }),
      })

      let finalBooking = res.booking
      if (isSplitPayment) {
        const participants = splitNamesText
          .split(',')
          .map((entry) => {
            const [name, phone] = entry.split(':').map((s) => s.trim())
            return { payerName: name || 'Friend', payerPhone: phone || '9845099999' }
          })
          .slice(0, 10)
        if (participants.length >= 2) {
          const shares = await apiRequest<LaneBookingDTO['splitShares']>(
            `/api/v1/bookings/${finalBooking.id}/split-links`,
            {
              method: 'POST',
              body: JSON.stringify({ participants }),
            },
          )
          finalBooking = { ...finalBooking, splitShares: shares }
        }
      }

      setCreatedBooking(finalBooking)
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      await queryClient.invalidateQueries({ queryKey: ['lane-availability'] })
      setFeedback(`Lane booked! QR Ticket: ${finalBooking.qrTicketCode}`)
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Booking failed.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> DYNAMIC PRICING · 5-MIN LANE LOCKS · UPI SPLIT-BILL
          </div>
          <h1>
            Book a bowling lane<span className="heading-period">.</span>
          </h1>
          <p>
            Pick exact lanes, add shoe rentals &amp; F&amp;B combos, unlock Happy Hours or ₹25/player
            first-time off, and split UPI bills up to 10 friends.
          </p>
        </div>
        <Link href="/book/organizers" className="secondary-button">
          Hire a Scorekeeper
        </Link>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {/* Alley Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {alleys.map((alley) => {
          const active = selectedAlley?.id === alley.id
          return (
            <button
              key={alley.id}
              type="button"
              onClick={() => {
                setSelectedAlleyId(alley.id)
                setSelectedLanes([1])
              }}
              className={`panel p-4 text-left cursor-pointer transition ${
                active ? 'border-[#2e4b3d] ring-2 ring-[#96b19d]/40' : 'hover:border-[#b9c8ba]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#edf2ed] text-[#2e4b3d]">
                  ★ {alley.rating} ({alley.reviewCount})
                </span>
                <span className="text-[11px] font-bold text-[#26392f]">
                  {alley.totalLanes} lanes
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#26392f] m-0">{alley.name}</h3>
              <p className="text-[11px] text-[#858a83] mt-1 mb-2 flex items-center gap-1">
                <MapPin size={11} /> {alley.city}
              </p>

              {alley.kingOfAlleyWeekly && (
                <div className="text-[10px] font-semibold text-[#815b2c] bg-[#f6f0e5] px-2 py-1 rounded mb-2 flex items-center gap-1">
                  <Crown size={11} /> King: {alley.kingOfAlleyWeekly.fullName} ({alley.kingOfAlleyWeekly.score})
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#f0f0ec]">
                <strong className="text-sm text-[#2e4b3d]">₹{alley.baseHourlyRate}/hr</strong>
                {alley.pricingRules && alley.pricingRules.length > 0 && (
                  <span className="text-[10px] font-bold text-[#8a6740]">
                    Off-Peak ₹{alley.pricingRules[0].discountedHourlyRate}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </section>

      {selectedAlley && (
        <form onSubmit={handleConfirmBooking} className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
          <div className="panel p-5 space-y-4">
            <div className="section-kicker">INTERACTIVE LANE &amp; ADD-ON PICKER · {selectedAlley.name.toUpperCase()}</div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#555d54] mb-1">Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#555d54] mb-1">Start Time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#555d54] mb-1">Hours</label>
                <select
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number.parseInt(e.target.value, 10))}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                >
                  {[1, 2, 3, 4].map((h) => (
                    <option key={h} value={h}>
                      {h} hr{h > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                  Players (max 10)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={playerCount}
                  onChange={(e) =>
                    setPlayerCount(Math.max(1, Math.min(10, Number.parseInt(e.target.value, 10) || 1)))
                  }
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                />
              </div>
            </div>

            {/* Lane Picker Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#26392f]">Select Lane Numbers</span>
                <span className="text-[11px] text-[#858a83]">
                  Grey = Walk-in blocked / booked
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {Array.from({ length: selectedAlley.totalLanes }, (_, idx) => idx + 1).map((lane) => {
                  const unavailable = availability?.unavailableLanes.includes(lane)
                  const picked = selectedLanes.includes(lane)
                  return (
                    <button
                      key={lane}
                      type="button"
                      disabled={unavailable}
                      onClick={() => toggleLane(lane)}
                      className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        unavailable
                          ? 'bg-[#efefe9] text-[#b0b3ac] border-[#e5e6e0] cursor-not-allowed line-through'
                          : picked
                            ? 'bg-[#2e4b3d] text-white border-[#2e4b3d]'
                            : 'bg-white text-[#26392f] border-[#e5e6e0] hover:border-[#2e4b3d]'
                      }`}
                    >
                      Lane {lane}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Shoe Rentals & F&B Add-ons */}
            {selectedAlley.addons && selectedAlley.addons.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#f0f0ec]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#26392f]">Shoe Rentals &amp; F&amp;B Combos</span>
                  <select
                    value={shoeSize}
                    onChange={(e) => setShoeSize(e.target.value)}
                    className="px-2 py-1 text-[11px] rounded border border-[#e5e6e0] bg-[#fafaf8]"
                  >
                    {['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'].map((s) => (
                      <option key={s} value={s}>
                        Shoe Size: {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  {selectedAlley.addons.map((addon) => {
                    const qty = addonQty[addon.id] ?? 0
                    return (
                      <div
                        key={addon.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-[#fafaf8] border border-[#ecece7]"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#26392f]">{addon.name}</div>
                          <small className="text-[11px] text-[#858a83]">
                            {addon.category.replace('_', ' ')} · ₹{addon.price}
                          </small>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAddonQty((prev) => ({
                                ...prev,
                                [addon.id]: Math.max(0, (prev[addon.id] ?? 0) - 1),
                              }))
                            }
                            className="w-7 h-7 rounded bg-white border border-[#ddd] font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold w-4 text-center">{qty}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAddonQty((prev) => ({
                                ...prev,
                                [addon.id]: (prev[addon.id] ?? 0) + 1,
                              }))
                            }
                            className="w-7 h-7 rounded bg-white border border-[#ddd] font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Checkout & Split-Bill Panel */}
          <div className="panel p-5 space-y-4">
            <div className="section-kicker">CHECKOUT &amp; GROUP SPLIT-BILL</div>
            {quote && (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#858a83]">
                    Lane rate ({selectedLanes.length} lane × {durationHours}h)
                  </span>
                  <strong>₹{quote.laneSubtotal}</strong>
                </div>
                {quote.appliedPricingRule && (
                  <div className="flex justify-between text-[#3f6a46] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles size={12} /> {quote.appliedPricingRule}
                    </span>
                    <span>₹{quote.effectiveHourlyRate}/hr</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#858a83]">Shoes &amp; F&amp;B add-ons</span>
                  <strong>₹{quote.addonsSubtotal}</strong>
                </div>
                {quote.firstTimeDiscount > 0 && (
                  <div className="flex justify-between text-[#3f6a46] font-semibold">
                    <span>First-Time User Offer (₹25 × {playerCount})</span>
                    <span>-₹{quote.firstTimeDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#ecece7] text-base font-extrabold text-[#2e4b3d]">
                  <span>Total Payable</span>
                  <span>₹{quote.totalAmount}</span>
                </div>
                <div className="text-[11px] text-[#858a83]">
                  Estimated per player ({playerCount}): <strong>₹{quote.perPlayerShare}</strong>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#f0f0ec] space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#26392f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSplitPayment}
                  onChange={(e) => setIsSplitPayment(e.target.checked)}
                />
                Generate Group UPI Split-Payment Links (up to 10 friends)
              </label>

              {isSplitPayment && (
                <div>
                  <label className="block text-[10px] text-[#858a83] mb-1">
                    Participants (Name:Phone, comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={splitNamesText}
                    onChange={(e) => setSplitNamesText(e.target.value)}
                    className="w-full p-2 text-[11px] rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                  />
                </div>
              )}
            </div>

            <button type="submit" className="primary-button w-full">
              <Check size={15} /> {isSplitPayment ? 'Lock Lanes & Generate Split Links' : 'Confirm & Generate QR Ticket'}
            </button>

            {createdBooking && (
              <div className="p-3 rounded-lg bg-[#edf2ed] border border-[#c4d7c5] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#2e4b3d]">
                  <span className="inline-flex items-center gap-1">
                    <QrCode size={14} /> Ticket: {createdBooking.qrTicketCode}
                  </span>
                  <span>{createdBooking.paymentStatus}</span>
                </div>
                {createdBooking.splitShares && createdBooking.splitShares.length > 0 && (
                  <div className="space-y-1">
                    {createdBooking.splitShares.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded border border-[#dce6dc]"
                      >
                        <span>
                          {s.payerName} · ₹{s.amountDue} ({s.status})
                        </span>
                        <Link
                          href={s.paymentLinkUrl}
                          className="text-[#2e4b3d] font-bold inline-flex items-center gap-1"
                        >
                          <Share2 size={11} /> Pay Share
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      )}

      {/* User's Recent Bookings & Active Split Links */}
      {myBookings.length > 0 && (
        <section className="panel p-4 space-y-3">
          <div className="section-kicker">MY LANE BOOKINGS &amp; QR TICKETS</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myBookings.map((b) => (
              <div key={b.id} className="p-3.5 rounded-xl border border-[#ecece7] bg-[#fafaf8] space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-[#26392f] flex items-center gap-1.5">
                    <Ticket size={14} className="text-[#2e4b3d]" /> {b.alleyName ?? 'Bowling Alley'}
                  </strong>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#edf2ed] text-[#2e4b3d]">
                    {b.paymentStatus} {b.isCheckedIn ? '· CHECKED IN' : ''}
                  </span>
                </div>
                <div className="text-xs text-[#6e746c]">
                  {b.bookingDate} at {b.startTime} · Lanes {b.selectedLanes.join(', ')} · QR:{' '}
                  <strong>{b.qrTicketCode}</strong> · Total ₹{b.totalAmount}
                </div>
                {b.splitShares && b.splitShares.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {b.splitShares.map((share) => (
                      <Link
                        key={share.id}
                        href={share.paymentLinkUrl}
                        className={`text-[10px] font-bold px-2 py-1 rounded no-underline ${
                          share.status === 'PAID'
                            ? 'bg-[#edf3ed] text-[#3f6a46]'
                            : 'bg-[#f6f0e5] text-[#815b2c]'
                        }`}
                      >
                        {share.payerName}: ₹{share.amountDue} ({share.status})
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
