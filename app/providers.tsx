'use client'

import { onIdTokenChanged } from 'firebase/auth'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ThemeProvider } from 'next-themes'
import { clearFirebaseSession, establishFirebaseSession, firebaseAuth } from '@/lib/auth/client'

function FirebaseSessionBridge() {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => onIdTokenChanged(firebaseAuth, async (user) => {
    try {
      if (user) {
        await establishFirebaseSession(user)
        if (pathname === '/') router.refresh()
      } else {
        await clearFirebaseSession()
      }
    } catch {
      // The auth page retries session creation before completing sign-in.
    }
  }), [pathname, router])

  return null
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
      <FirebaseSessionBridge />
      {children}
    </ThemeProvider>
  )
}
