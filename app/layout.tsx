import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Saira_Condensed } from 'next/font/google'
import './globals.css'

const _geist = Geist({ subsets: ['latin'] })
const _saira = Saira_Condensed({ subsets: ['latin'], weight: ['500', '600'] })

export const metadata: Metadata = {
  title: 'Excelsior Sportswear | Hoodies',
  description:
    'Walk the Excelsior Sportswear store room. Pullover hoodies in nine colorways, $65, sizes S through 2XL.',
  generator: 'v0.app',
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
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  colorScheme: 'dark',
  themeColor: '#0a0a0b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <head>
        <link rel="preload" as="image" href="/store/marble-floor.png" />
      </head>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
