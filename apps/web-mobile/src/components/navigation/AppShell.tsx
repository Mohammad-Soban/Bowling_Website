'use client'

import { useState, type ReactNode } from 'react'
import { AuthModal } from '../shared/AuthModal'
import { DesktopSidebar, DesktopTopNav } from './DesktopTopNav'
import { MobileBottomNav } from './MobileBottomNav'

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="app-frame">
      <DesktopSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main-area">
        <DesktopTopNav onMenu={() => setMenuOpen(true)} />
        <main className="dashboard-content">{children}</main>
        <footer className="site-footer">
          <span>Rollcall · Live Scoring, Tournaments & Lane Bookings</span>
          <span className="flex gap-3">
            <a href="/network/guides/how-to-score-live">Scoring Guide</a>
            <a href="/partner/dashboard">Partner Portal</a>
          </span>
        </footer>
      </div>
      <MobileBottomNav />
      <AuthModal />
    </div>
  )
}
