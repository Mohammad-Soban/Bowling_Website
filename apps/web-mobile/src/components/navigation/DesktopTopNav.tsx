'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity,
  ArrowRight,
  Award,
  Bell,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  CircleDot,
  Compass,
  MapPin,
  Menu,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

const navGroups = [
  {
    label: 'YOUR LANE',
    items: [
      { href: '/', label: 'Overview', icon: ChartNoAxesCombined },
      { href: '/scores/live', label: 'Live scores', icon: Activity, live: true },
      { href: '/scores/tournaments', label: 'Tournaments', icon: Trophy },
      { href: '/book/alleys', label: 'Book a lane', icon: Compass },
      { href: '/book/organizers', label: 'Scorekeepers', icon: UserCheck },
      { href: '/network/community', label: 'Community', icon: Users },
    ],
  },
  {
    label: 'YOUR GAME',
    items: [
      { href: '/profile/stats', label: 'My stats & profile', icon: Award },
      { href: '/profile/squads', label: 'Squads & clubs', icon: Users },
      { href: '/profile/awards', label: 'Awards cabinet', icon: Trophy },
      { href: '/partner/dashboard', label: 'Partner portal', icon: Building2 },
    ],
  },
]

export function DesktopSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const { user, setAuthModalOpen } = useAuth()
  const initials =
    user?.displayAbbr?.slice(0, 2) ||
    user?.fullName
      ?.split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2) ||
    'AK'

  return (
    <>
      {open && (
        <button aria-label="Close navigation" className="sidebar-scrim" onClick={onClose} />
      )}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Link href="/" className="brand-lockup" onClick={onClose}>
            <div className="brand-icon">
              <CircleDot size={19} strokeWidth={2.5} />
            </div>
            <span>
              roll<span className="brand-light">call</span>
              <span className="brand-period">.</span>
            </span>
          </Link>
          <button
            className="mobile-close icon-button"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {navGroups.map((group, groupIndex) => (
          <div key={group.label}>
            <div
              className={`sidebar-label ${groupIndex > 0 ? 'sidebar-label-spaced' : ''}`}
            >
              {group.label}
            </div>
            <nav className="side-nav" aria-label={group.label}>
              {group.items.map(({ href, label, icon: Icon, live }) => {
                const isActive =
                  href === '/' ? pathname === '/' : pathname.startsWith(href)
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{label}</span>
                    {live && <span className="nav-live-dot" />}
                  </Link>
                )
              })}
            </nav>
          </div>
        ))}

        <div className="sidebar-plus mt-5">
          <div className="plus-mark">
            <Sparkles size={15} />
          </div>
          <p className="plus-title">
            {user?.isPlusMember ? 'Rollcall Plus Active' : 'Make room for more.'}
          </p>
          <p className="plus-copy">
            {user?.isPlusMember
              ? 'Ad-free feed & deep frame analytics unlocked.'
              : 'Go ad-free and unlock deep frame-by-frame analytics.'}
          </p>
          <Link href="/profile/stats" onClick={onClose} className="plus-link">
            {user?.isPlusMember ? 'View Plus analytics' : 'Explore Rollcall Plus'}{' '}
            <ArrowRight size={13} />
          </Link>
          {!user?.isPlusMember && (
            <span className="plus-price">
              ₹100 <span>/ 3m</span>
            </span>
          )}
        </div>

        <button
          className="profile-switch"
          onClick={() => {
            onClose()
            setAuthModalOpen(true)
          }}
        >
          <div className="avatar avatar-small">{initials}</div>
          <span className="profile-meta">
            <b>{user?.fullName ?? 'Arjun Kumar'}</b>
            <small>
              {user?.role ?? 'PLAYER'} · {user?.isPlusMember ? 'Plus' : 'Free'}
            </small>
          </span>
          <ChevronDown size={15} />
        </button>
      </aside>
    </>
  )
}

export function DesktopTopNav({ onMenu }: { onMenu: () => void }) {
  const { user, selectedCity, setSelectedCity, setAuthModalOpen } = useAuth()
  const initials =
    user?.displayAbbr?.slice(0, 2) ||
    user?.fullName
      ?.split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2) ||
    'AK'

  return (
    <header className="topbar">
      <button
        className="mobile-menu icon-button"
        onClick={onMenu}
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      <div className="location-select">
        <MapPin size={14} className="text-[#9c6e4e]" />
        <select
          aria-label="Select city"
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
        >
          <option value="Bengaluru">Bengaluru</option>
          <option value="Mumbai">Mumbai</option>
          <option value="All Cities">All Cities</option>
        </select>
      </div>

      <div className="topbar-spacer" />

      <Link href="/book/alleys" className="search-box no-underline">
        <Search size={15} />
        <span className="text-xs text-[#999d96]">Search alleys, brackets...</span>
      </Link>

      <Link
        href="/scores/live"
        className="icon-button notification-button"
        aria-label="Live activity"
      >
        <Bell size={18} />
        <span className="notification-dot" />
      </Link>

      <button
        onClick={() => setAuthModalOpen(true)}
        className="avatar avatar-top"
        title="Switch account or sign in"
      >
        {initials}
      </button>
    </header>
  )
}
