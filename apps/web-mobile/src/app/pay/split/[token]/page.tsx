'use client'

import Link from 'next/link'
import { use, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, Smartphone } from 'lucide-react'
import { apiRequest } from '@/lib/api-client'

interface SplitShareDetail {
  id: string
  splitToken: string
  payerName: string
  payerPhone: string
  amountDue: number
  status: string
  gatewayTxnId: string | null
  booking: {
    qrTicketCode: string
    bookingDate: string
    startTime: string
    totalAmount: number
    paymentStatus: string
    alley: { name: string; city: string; address: string }
    splitShares: { id: string; payerName: string; amountDue: number; status: string }[]
  }
}

export default function SplitPaymentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const queryClient = useQueryClient()
  const [provider, setProvider] = useState<'CASHFREE' | 'RAZORPAY'>('CASHFREE')
  const [paying, setPaying] = useState(false)

  const { data: share, isLoading } = useQuery({
    queryKey: ['split-share', token],
    queryFn: () =>
      apiRequest<SplitShareDetail>(`/api/v1/bookings/split/${encodeURIComponent(token)}`, {
        skipAuth: true,
      }),
  })

  async function handlePayNow() {
    setPaying(true)
    try {
      await apiRequest(`/api/v1/bookings/split/${encodeURIComponent(token)}/pay`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ provider }),
      })
      await queryClient.invalidateQueries({ queryKey: ['split-share', token] })
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <Link href="/book/alleys" className="secondary-button text-xs">
        <ArrowLeft size={14} /> Back to Alley Booking
      </Link>

      {isLoading || !share ? (
        <div className="panel p-6 text-xs text-[#858a83]">Loading UPI split-payment link...</div>
      ) : (
        <div className="panel p-5 space-y-4">
          <div className="section-kicker">ROLLCALL GROUP UPI SPLIT CHECKOUT</div>
          <h1 className="text-xl font-bold text-[#26392f] m-0">
            {share.booking.alley.name} · {share.booking.alley.city}
          </h1>
          <p className="text-xs text-[#858a83] m-0">
            {share.booking.bookingDate} at {share.booking.startTime} · QR Ticket:{' '}
            <strong>{share.booking.qrTicketCode}</strong>
          </p>

          <div className="p-4 rounded-xl bg-[#f5f2eb] border border-[#e7dfd0] flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-[#84643c]">YOUR SHARE ({share.payerName})</div>
              <div className="text-2xl font-extrabold text-[#2e4b3d]">₹{share.amountDue}</div>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                share.status === 'PAID'
                  ? 'bg-[#edf3ed] text-[#3f6a46]'
                  : 'bg-white text-[#815b2c]'
              }`}
            >
              {share.status}
            </span>
          </div>

          {share.status !== 'PAID' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                  Select UPI Gateway (Gateway Abstraction)
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as 'CASHFREE' | 'RAZORPAY')}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
                >
                  <option value="CASHFREE">Cashfree UPI (0% MDR · Primary)</option>
                  <option value="RAZORPAY">Razorpay UPI (Failover)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handlePayNow}
                disabled={paying}
                className="primary-button w-full"
              >
                <Smartphone size={15} /> {paying ? 'Processing UPI...' : `Pay ₹${share.amountDue} via UPI`}
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[#edf3ed] text-[#2e4b3d] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 size={16} /> Paid via {share.gatewayTxnId} · Booking Status:{' '}
              {share.booking.paymentStatus}
            </div>
          )}

          <div className="pt-3 border-t border-[#ecece7] space-y-1.5">
            <div className="text-[11px] font-bold text-[#858a83]">GROUP SPLIT PROGRESS</div>
            {share.booking.splitShares.map((item) => (
              <div key={item.id} className="flex justify-between text-xs">
                <span>{item.payerName}</span>
                <span className={item.status === 'PAID' ? 'text-[#3f6a46] font-bold' : 'text-[#815b2c]'}>
                  ₹{item.amountDue} · {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
