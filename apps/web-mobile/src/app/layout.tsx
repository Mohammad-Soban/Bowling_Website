import type { Metadata, Viewport } from 'next'
import './globals.css'
import { QueryProvider } from '@/lib/query-client'
import { AuthProvider } from '@/lib/auth-context'
import { AppShell } from '@/components/navigation/AppShell'

export const metadata: Metadata = {
  title: 'Rollcall — Find your people. Find your lane.',
  description:
    'Live bowling scores, Round-Robin tournaments, lane bookings with UPI split-bill, and verified scorekeepers.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7f7f5',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <QueryProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
