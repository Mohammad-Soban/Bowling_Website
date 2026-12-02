'use client'

import { useState } from 'react'
import { ShieldCheck, Smartphone, X } from 'lucide-react'
import { apiRequest } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, personas, user, switchPersona, loginWithOtp } = useAuth()
  const [phoneNumber, setPhoneNumber] = useState('9845099999')
  const [fullName, setFullName] = useState('')
  const [abbr, setAbbr] = useState('')
  const [otp, setOtp] = useState('123456')
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!authModalOpen) return null

  async function handleRequestOtp() {
    setError(null)
    setBusy(true)
    try {
      await apiRequest('/api/v1/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber }),
        skipAuth: true,
      })
      setOtpSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP')
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await loginWithOtp({
        phoneNumber,
        otp,
        fullName: fullName.trim() || undefined,
        displayAbbr: abbr.trim() || undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18241d]/55 p-4">
      <div className="panel w-full max-w-md p-5 relative">
        <button
          aria-label="Close sign in modal"
          onClick={() => setAuthModalOpen(false)}
          className="icon-button absolute top-3 right-3"
        >
          <X size={18} />
        </button>

        <div className="section-kicker mb-1">
          <Smartphone size={12} /> MOBILE OTP AUTH & PERSONA SWITCHER
        </div>
        <h2 className="text-lg font-bold text-[#26392f] m-0">Sign in to Rollcall</h2>
        <p className="text-xs text-[#858a83] mt-1 mb-4">
          Use Indian 10-digit Mobile OTP (dev test OTP: <code>123456</code>) or switch seeded demo
          roles below.
        </p>

        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-[#555d54] mb-1">
              Mobile Number
            </label>
            <div className="flex gap-2">
              <input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="9845011111"
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              />
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={busy}
                className="secondary-button text-xs"
              >
                {otpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                Name (new user)
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Shetty"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#555d54] mb-1">
                3-Letter Abbr
              </label>
              <input
                value={abbr}
                onChange={(e) => setAbbr(e.target.value.toUpperCase().slice(0, 4))}
                placeholder="PRI"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#555d54] mb-1">6-Digit OTP</label>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
          </div>

          {error && <p className="text-xs text-[#b84238] font-medium m-0">{error}</p>}

          <button type="submit" disabled={busy} className="primary-button w-full">
            <ShieldCheck size={15} /> Verify & Continue
          </button>
        </form>

        {personas.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#ecece7]">
            <p className="text-[11px] font-bold text-[#767c74] uppercase tracking-wider mb-2">
              Quick Switch Seeded Personas
            </p>
            <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto">
              {personas.map((persona) => {
                const active = user?.id === persona.id
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={async () => {
                      await switchPersona(persona.id)
                      setAuthModalOpen(false)
                    }}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-left border text-xs cursor-pointer ${
                      active
                        ? 'bg-[#edf2ed] border-[#96b19d] text-[#2e4b3d] font-bold'
                        : 'bg-[#fafaf8] border-[#e9eae5] text-[#454a44]'
                    }`}
                  >
                    <span>
                      {persona.fullName}{' '}
                      <small className="text-[#858a83]">({persona.role})</small>
                    </span>
                    <span className="text-[10px] font-bold">
                      {persona.isPlusMember ? 'PLUS' : 'FREE'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
