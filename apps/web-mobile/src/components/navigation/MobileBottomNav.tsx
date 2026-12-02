'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Activity, Compass, Home, User, Users } from 'lucide-react'

const tabs = [
  { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/scores/live',
    label: 'Scores',
    icon: Activity,
    match: (p: string) => p.startsWith('/scores'),
  },
  {
    href: '/book/alleys',
    label: 'Book',
    icon: Compass,
    center: true,
    match: (p: string) => p.startsWith('/book') || p.startsWith('/partner'),
  },
  {
    href: '/network/community',
    label: 'Network',
    icon: Users,
    match: (p: string) => p.startsWith('/network'),
  },
  {
    href: '/profile/stats',
    label: 'Profile',
    icon: User,
    match: (p: string) => p.startsWith('/profile'),
  },
]

export function MobileBottomNav() {
  const pathname = usePathname()

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile bottom navigation">
      {tabs.map(({ href, label, icon: Icon, center, match }) => {
        const active = match(pathname)
        return (
          <Link
            key={href}
            href={href}
            className={active ? 'mobile-nav-active' : ''}
          >
            {center ? (
              <span className="mobile-book-pill">
                <Icon size={17} />
              </span>
            ) : (
              <Icon size={19} />
            )}
            <span>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
