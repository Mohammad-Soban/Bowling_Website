'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle2, Lock, QrCode, Sparkles, Wallet } from 'lucide-react'
import { apiRequest } from '@/lib/api-client'

interface PartnerAlleyOverview {
  id: string
  name: string
  city: string
  totalLanes: number
  baseHourlyRate: number
  pricingRules: {
    id: string
    ruleName: string
    startTime: string
    endTime: string
    discountedHourlyRate: number
  }[]
  laneBlocks: {
    id: string
    laneNumbers: number[]
    blockDate: string
    startTime: string
    endTime: string
    reason: string
  }[]
  bookings: {
    id: string
    qrTicketCode: string
    bookingDate: string
    startTime: string
    selectedLanes: number[]
    totalAmount: number
    isCheckedIn: boolean
    paymentStatus: string
    user: { fullName: string; phoneNumber: string }
  }[]
  payoutSummary: {
    grossRevenue: number
    platformFee: number
    netPayout: number
    totalBookings: number
    checkedInCount: number
  }
}

export function PartnerDashboardFeature() {
  const queryClient = useQueryClient()

  const [qrInput, setQrInput] = useState('RC-SZ-88412')
  const [qrResult, setQrResult] = useState<string | null>(null)
  const [blockLanesInput, setBlockLanesInput] = useState('5, 6')
  const [blockDate, setBlockDate] = useState('')
  useEffect(() => {
    setBlockDate(new Date().toISOString().slice(0, 10))
  }, [])
  const [blockStart, setBlockStart] = useState('18:00')
  const [blockEnd, setBlockEnd] = useState('20:00')
  const [blockReason, setBlockReason] = useState('Walk-in Birthday Party')

  const [ruleName, setRuleName] = useState('Friday Early Bird')
  const [ruleRate, setRuleRate] = useState('290')
  const [feedback, setFeedback] = useState<string | null>(null)

  const { data: alleys = [] } = useQuery({
    queryKey: ['partner-overview'],
    queryFn: () => apiRequest<PartnerAlleyOverview[]>('/api/v1/partner/overview'),
  })

  const alley = alleys[0]

  async function handleVerifyQr(e: React.FormEvent) {
    e.preventDefault()
    setQrResult(null)
    try {
      const res = await apiRequest<{
        qrTicketCode: string
        selectedLanes: number[]
        user: { fullName: string }
      }>('/api/v1/partner/bookings/scan-qr', {
        method: 'POST',
        body: JSON.stringify({ qrTicketCode: qrInput }),
      })
      await queryClient.invalidateQueries({ queryKey: ['partner-overview'] })
      setQrResult(
        `Checked in ${res.user.fullName} (${res.qrTicketCode}) for Lanes ${res.selectedLanes.join(', ')}!`,
      )
    } catch (err) {
      setQrResult(err instanceof Error ? err.message : 'Invalid QR code.')
    }
  }

  async function handleBlockLanes(e: React.FormEvent) {
    e.preventDefault()
    if (!alley) return
    setFeedback(null)
    const laneNumbers = blockLanesInput
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n >= 1)

    await apiRequest(`/api/v1/partner/alleys/${alley.id}/block-lanes`, {
      method: 'POST',
      body: JSON.stringify({
        laneNumbers,
        blockDate,
        startTime: blockStart,
        endTime: blockEnd,
        reason: blockReason,
      }),
    })
    await queryClient.invalidateQueries({ queryKey: ['partner-overview'] })
    setFeedback(`Walk-in block created for Lanes ${laneNumbers.join(', ')}!`)
  }

  async function handleAddPricingRule(e: React.FormEvent) {
    e.preventDefault()
    if (!alley) return
    await apiRequest(`/api/v1/partner/alleys/${alley.id}/pricing-rules`, {
      method: 'POST',
      body: JSON.stringify({
        ruleName,
        daysOfWeek: [1, 2, 3, 4, 5],
        startTime: '11:00',
        endTime: '15:00',
        discountedHourlyRate: Number.parseFloat(ruleRate) || 290,
        isActive: true,
      }),
    })
    await queryClient.invalidateQueries({ queryKey: ['partner-overview'] })
    setFeedback(`Off-peak offer "${ruleName}" activated!`)
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> ALLEY OWNER SELF-SERVE PORTAL
          </div>
          <h1>
            Partner Dashboard<span className="heading-period">.</span>
          </h1>
          <p>
            Scan customer QR booking tickets, block lanes for walk-ins, configure off-peak Happy
            Hours, and track Easy Split payouts.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {alley && (
        <>
          {/* Payout & Operations Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83] flex items-center gap-1">
                <Building2 size={12} /> PARTNER VENUE
              </div>
              <div className="text-base font-bold text-[#26392f] mt-1">{alley.name}</div>
              <small className="text-[11px] text-[#858a83]">
                {alley.city} · {alley.totalLanes} lanes
              </small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83] flex items-center gap-1">
                <Wallet size={12} /> GROSS REVENUE
              </div>
              <div className="text-xl font-extrabold text-[#2e4b3d] mt-1">
                ₹{alley.payoutSummary.grossRevenue}
              </div>
              <small className="text-[11px] text-[#858a83]">
                {alley.payoutSummary.totalBookings} bookings
              </small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">NET SETTLEMENT (92%)</div>
              <div className="text-xl font-extrabold text-[#3f6a46] mt-1">
                ₹{alley.payoutSummary.netPayout}
              </div>
              <small className="text-[11px] text-[#858a83]">
                Platform fee: ₹{alley.payoutSummary.platformFee}
              </small>
            </div>
            <div className="panel p-4">
              <div className="text-[10px] font-bold text-[#858a83]">QR CHECK-INS</div>
              <div className="text-xl font-extrabold text-[#26392f] mt-1">
                {alley.payoutSummary.checkedInCount} / {alley.payoutSummary.totalBookings}
              </div>
              <small className="text-[11px] text-[#858a83]">Verified at front desk</small>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* QR Ticket Verification */}
            <form onSubmit={handleVerifyQr} className="panel p-4 space-y-3">
              <div className="section-kicker">
                <QrCode size={13} /> VERIFY BOOKING QR TICKET
              </div>
              <p className="text-xs text-[#858a83] m-0">
                Enter or scan customer QR code (try seeded <code>RC-SZ-88412</code>).
              </p>
              <input
                required
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              />
              <button type="submit" className="primary-button w-full">
                <CheckCircle2 size={14} /> Verify &amp; Check In
              </button>
              {qrResult && <p className="text-xs font-semibold text-[#2e4b3d] m-0">{qrResult}</p>}
            </form>

            {/* Manual Walk-in Lane Block */}
            <form onSubmit={handleBlockLanes} className="panel p-4 space-y-2.5">
              <div className="section-kicker">
                <Lock size={13} /> BLOCK LANES FOR WALK-INS
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={blockLanesInput}
                  onChange={(e) => setBlockLanesInput(e.target.value)}
                  placeholder="Lanes (e.g. 5, 6)"
                  className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
                />
                <input
                  type="date"
                  value={blockDate}
                  onChange={(e) => setBlockDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
                />
                <input
                  type="time"
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
                />
                <input
                  type="time"
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
                />
              </div>
              <input
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Reason"
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
              />
              <button type="submit" className="secondary-button w-full">
                Block Selected Lanes
              </button>
            </form>

            {/* Off-Peak Pricing Rule Creator */}
            <form onSubmit={handleAddPricingRule} className="panel p-4 space-y-2.5">
              <div className="section-kicker">
                <Sparkles size={13} /> ADD OFF-PEAK OFFER
              </div>
              <input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Offer Name"
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
              />
              <input
                type="number"
                value={ruleRate}
                onChange={(e) => setRuleRate(e.target.value)}
                placeholder="Discounted Hourly Rate (₹)"
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[#e5e6e0] bg-[#fafaf8]"
              />
              <button type="submit" className="secondary-button w-full">
                Activate Happy Hour Rule
              </button>
              <div className="text-[11px] text-[#858a83]">
                Active rules: {alley.pricingRules.map((r) => `${r.ruleName} (₹${r.discountedHourlyRate})`).join(', ')}
              </div>
            </form>
          </div>

          {/* Bookings & Walk-in Blocks Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="panel p-4">
              <div className="section-kicker mb-2">RECENT LANE BOOKINGS</div>
              <div className="divide-y divide-[#f0f0ec] text-xs">
                {alley.bookings.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <strong className="text-[#26392f]">{b.user.fullName}</strong> · QR:{' '}
                      <code>{b.qrTicketCode}</code>
                      <div className="text-[11px] text-[#858a83]">
                        {b.bookingDate} {b.startTime} · Lanes {b.selectedLanes.join(', ')}
                      </div>
                    </div>
                    <div className="text-right">
                      <strong className="text-[#2e4b3d]">₹{b.totalAmount}</strong>
                      <div className="text-[10px] font-bold">
                        {b.isCheckedIn ? 'CHECKED IN' : b.paymentStatus}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel p-4">
              <div className="section-kicker mb-2">ACTIVE WALK-IN LANE BLOCKS</div>
              <div className="divide-y divide-[#f0f0ec] text-xs">
                {alley.laneBlocks.map((blk) => (
                  <div key={blk.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <strong className="text-[#26392f]">Lanes {blk.laneNumbers.join(', ')}</strong>
                      <div className="text-[11px] text-[#858a83]">
                        {blk.blockDate} · {blk.startTime}–{blk.endTime}
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#f6f0e5] text-[#815b2c] font-semibold">
                      {blk.reason}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
