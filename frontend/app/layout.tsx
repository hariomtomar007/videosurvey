import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Video Survey Platform',
  description: 'Privacy-first video survey platform with face detection',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}