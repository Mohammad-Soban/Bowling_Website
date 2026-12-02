'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Heart, Send } from 'lucide-react'
import type { CommunityPostDTO } from '@repo/shared-types'
import { apiRequest } from '@/lib/api-client'
import { AdSlotWrapper } from '@/components/ads/AdSlotWrapper'
import { SponsoredPostCard } from '@/components/ads/SponsoredPostCard'

const guides = [
  {
    slug: 'how-to-host-a-tournament',
    title: 'How to Host a Tournament',
    desc: 'Set up Round Robin or Group Stages, assign a verified Scorekeeper, and log audit adjustments.',
  },
  {
    slug: 'how-to-score-live',
    title: 'How to Score Live',
    desc: 'Use Mode A 10-frame grids, enable GPS Venue Verification, and request Dual-Captain confirmation.',
  },
  {
    slug: 'how-to-scan-score-screen',
    title: 'How to Scan the Score Screen at Match End',
    desc: 'Capture clear overhead monitor proofs to lock verified high scores and earn King of the Alley.',
  },
]

export function CommunityFeature() {
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const [posting, setPosting] = useState(false)

  const { data: posts = [] } = useQuery({
    queryKey: ['community-posts'],
    queryFn: () => apiRequest<CommunityPostDTO[]>('/api/v1/community/posts', { skipAuth: true }),
  })

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setPosting(true)
    try {
      await apiRequest('/api/v1/community/posts', {
        method: 'POST',
        body: JSON.stringify({ content: content.trim(), mediaUrls: [] }),
      })
      setContent('')
      await queryClient.invalidateQueries({ queryKey: ['community-posts'] })
    } finally {
      setPosting(false)
    }
  }

  async function handleLike(postId: string) {
    await apiRequest(`/api/v1/community/posts/${postId}/like`, {
      method: 'POST',
      skipAuth: true,
    })
    await queryClient.invalidateQueries({ queryKey: ['community-posts'] })
  }

  return (
    <div className="space-y-5">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> BOWLER COMMUNITY &amp; INTERACTIVE GUIDES
          </div>
          <h1>
            Network<span className="heading-period">.</span>
          </h1>
          <p>
            Share verified scorecards, follow local league organizers, and explore step-by-step
            Rollcall tutorials.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_0.9fr] gap-4">
        <div className="space-y-4">
          <form onSubmit={handleCreatePost} className="panel p-4 space-y-2.5">
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share a strike streak, lane condition note, or tournament recap..."
              className="w-full p-2.5 text-xs rounded-lg border border-[#e5e6e0] bg-[#fafaf8]"
            />
            <div className="flex justify-end">
              <button type="submit" disabled={posting} className="primary-button">
                <Send size={14} /> {posting ? 'Posting...' : 'Post to Feed'}
              </button>
            </div>
          </form>

          <AdSlotWrapper slotLabel="Community In-Feed Placement" />

          <div className="space-y-3">
            {posts.map((post) =>
              post.isSponsoredAd ? (
                <SponsoredPostCard
                  key={post.id}
                  authorName={post.authorName}
                  content={post.content}
                  likesCount={post.likesCount}
                  onLike={() => handleLike(post.id)}
                />
              ) : (
                <article key={post.id} className="panel p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#e9d3bd] text-[#62402d] grid place-items-center text-xs font-bold">
                        {post.authorAbbr ?? post.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <strong className="text-xs text-[#26392f] block">{post.authorName}</strong>
                        <small className="text-[10px] text-[#858a83]">{post.authorRole}</small>
                      </div>
                    </div>
                    <small className="text-[10px] text-[#969a94]">
                      {new Date(post.createdAt).toLocaleDateString('en-IN')}
                    </small>
                  </div>
                  <p className="text-xs text-[#3c433b] leading-relaxed m-0">{post.content}</p>
                  <div className="pt-2 border-t border-[#f0f0ec] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleLike(post.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526d58] bg-transparent border-0 cursor-pointer"
                    >
                      <Heart size={14} /> {post.likesCount} likes
                    </button>
                  </div>
                </article>
              ),
            )}
          </div>
        </div>

        {/* Interactive Guides Sidebar */}
        <aside className="space-y-3">
          <div className="panel p-4 space-y-3">
            <div className="section-kicker">
              <BookOpen size={12} /> INTERACTIVE GUIDES
            </div>
            <div className="space-y-2.5">
              {guides.map((g) => (
                <Link
                  key={g.slug}
                  href={`/network/guides/${g.slug}`}
                  className="block p-3 rounded-lg bg-[#fafaf8] border border-[#ecece7] no-underline hover:border-[#96b19d] transition"
                >
                  <strong className="text-xs text-[#26392f] block">{g.title}</strong>
                  <p className="text-[11px] text-[#858a83] m-0 mt-1">{g.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
