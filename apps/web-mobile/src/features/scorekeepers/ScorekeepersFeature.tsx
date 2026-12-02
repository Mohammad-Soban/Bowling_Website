'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, CheckCircle2, Star, UserCheck } from 'lucide-react'
import type { BowlingAlleyDTO } from '@repo/shared-types'
import { apiRequest } from '@/lib/api-client'

interface ScorekeeperItem {
  userId: string
  fullName: string
  displayAbbr: string | null
  bio: string
  ratePerEvent: number
  averageRating: number
  totalReviews: number
  isVerified: boolean
  reviews: {
    id: string
    organizerName: string
    alleyName: string
    rating: number
    reviewText: string | null
  }[]
}

interface ScorekeeperBookingItem {
  id: string
  scorekeeperName: string
  alleyName: string
  eventDate: string
  status: string
  ratingGiven: number | null
  reviewText: string | null
}

export function ScorekeepersFeature() {
  const queryClient = useQueryClient()
  const [selectedAlleyId, setSelectedAlleyId] = useState('alley-strike-zone')
  const [eventDate, setEventDate] = useState('')
  useEffect(() => {
    setEventDate(new Date().toISOString().slice(0, 10))
  }, [])
  const [feedback, setFeedback] = useState<string | null>(null)
  const [reviewText, setReviewText] = useState('Sharp pin-math and smooth bracket timing!')
  const [rating, setRating] = useState(5)

  const { data: scorekeepers = [] } = useQuery({
    queryKey: ['scorekeepers'],
    queryFn: () => apiRequest<ScorekeeperItem[]>('/api/v1/scorekeepers', { skipAuth: true }),
  })

  const { data: alleys = [] } = useQuery({
    queryKey: ['alleys-all'],
    queryFn: () => apiRequest<BowlingAlleyDTO[]>('/api/v1/alleys', { skipAuth: true }),
  })

  const { data: myBookings = [] } = useQuery({
    queryKey: ['my-scorekeeper-bookings'],
    queryFn: () => apiRequest<ScorekeeperBookingItem[]>('/api/v1/scorekeepers/bookings/my'),
  })

  async function handleBookScorekeeper(scorekeeperId: string) {
    setFeedback(null)
    try {
      await apiRequest('/api/v1/scorekeepers/bookings', {
        method: 'POST',
        body: JSON.stringify({
          scorekeeperId,
          alleyId: selectedAlleyId,
          eventDate,
        }),
      })
      await queryClient.invalidateQueries({ queryKey: ['my-scorekeeper-bookings'] })
      setFeedback('Scorekeeper booked & confirmed for your event!')
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to book scorekeeper.')
    }
  }

  async function handleSubmitReview(bookingId: string) {
    await apiRequest(`/api/v1/scorekeepers/bookings/${bookingId}/review`, {
      method: 'POST',
      body: JSON.stringify({ ratingGiven: rating, reviewText }),
    })
    await queryClient.invalidateQueries({ queryKey: ['scorekeepers'] })
    await queryClient.invalidateQueries({ queryKey: ['my-scorekeeper-bookings'] })
    setFeedback('Review submitted & scorekeeper rating updated!')
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> SCOREKEEPER &amp; ORGANIZER MARKETPLACE
          </div>
          <h1>
            Verified Scorekeepers<span className="heading-period">.</span>
          </h1>
          <p>
            Hire certified league officials to run Round-Robin brackets, verify opposing scores,
            and manage corporate bowling nights.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="panel px-4 py-2.5 bg-[#edf2ed] border-[#c4d7c5] text-xs font-semibold text-[#2e4b3d]">
          {feedback}
        </div>
      )}

      {/* Event Context Bar */}
      <div className="panel p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-[#26392f]">Select Event Venue &amp; Date:</span>
        <select
          value={selectedAlleyId}
          onChange={(e) => setSelectedAlleyId(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
        >
          {alleys.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.city})
            </option>
          ))}
        </select>
        <input
          type="date"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
        />
      </div>

      {/* Scorekeeper Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {scorekeepers.map((sk) => (
          <article key={sk.userId} className="panel p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#e9d3bd] text-[#62402d] grid place-items-center text-sm font-extrabold">
                    {sk.displayAbbr ?? 'SK'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-base font-bold text-[#26392f] m-0">{sk.fullName}</h2>
                      {sk.isVerified && (
                        <span className="verified-badge">
                          <UserCheck size={11} /> Verified
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#815b2c] font-semibold flex items-center gap-1 mt-0.5">
                      <Star size={12} fill="#d5ad61" stroke="#d5ad61" /> {sk.averageRating} (
                      {sk.totalReviews} reviews)
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-extrabold text-[#2e4b3d]">₹{sk.ratePerEvent}</div>
                  <small className="text-[10px] text-[#858a83]">per event</small>
                </div>
              </div>

              <p className="text-xs text-[#555d54] leading-relaxed m-0">{sk.bio}</p>

              {sk.reviews.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#fafaf8] border border-[#ecece7] space-y-1">
                  <div className="text-[10px] font-bold text-[#858a83]">RECENT REVIEW</div>
                  <p className="text-[11px] text-[#3c433b] m-0">
                    “{sk.reviews[0].reviewText}” — <strong>{sk.reviews[0].organizerName}</strong>
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleBookScorekeeper(sk.userId)}
              className="primary-button w-full"
            >
              <Calendar size={14} /> Book {sk.fullName} for Event
            </button>
          </article>
        ))}
      </div>

      {/* My Hired Scorekeepers & Review Flow */}
      {myBookings.length > 0 && (
        <section className="panel p-5 space-y-3">
          <div className="section-kicker">MY SCOREKEEPER BOOKINGS</div>
          <div className="space-y-2.5">
            {myBookings.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-xl bg-[#fafaf8] border border-[#ecece7] flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <strong className="text-sm text-[#26392f]">{b.scorekeeperName}</strong>
                  <div className="text-xs text-[#858a83]">
                    {b.alleyName} · {b.eventDate} · Status: <strong>{b.status}</strong>
                  </div>
                </div>
                {b.ratingGiven ? (
                  <span className="text-xs font-bold text-[#3f6a46] inline-flex items-center gap-1">
                    <CheckCircle2 size={14} /> Rated {b.ratingGiven}/5
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number.parseInt(e.target.value, 10))}
                      className="px-2 py-1 text-xs rounded border border-[#ddd] bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} ★
                        </option>
                      ))}
                    </select>
                    <input
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      className="px-2.5 py-1 text-xs rounded border border-[#ddd] bg-white w-56"
                    />
                    <button
                      type="button"
                      onClick={() => handleSubmitReview(b.id)}
                      className="secondary-button text-xs"
                    >
                      Submit Review
                    </button>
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
