import { and, eq, inArray } from 'drizzle-orm'
import { UniEventApp } from '@/components/unievent/unievent-app'
import { getAuthenticatedUser } from '@/lib/auth/server'
import { getUserProfile, type UserRole } from '@/lib/auth/profile'
import { db } from '@/lib/db'
import { registrations } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'

export default async function Page() {
  let user: { id: string; name: string; email: string } | null = null
  let role: UserRole | null = null
  let registeredEventIds: number[] = []

  try {
    const authenticatedUser = await getAuthenticatedUser()
    if (authenticatedUser) {
      user = authenticatedUser
      const profile = await getUserProfile(authenticatedUser.id)
      role = profile?.role ?? null
      if (profile) {
        const rows = await db
          .select({ eventId: registrations.eventId })
          .from(registrations)
          .where(and(
            eq(registrations.userId, authenticatedUser.id),
            inArray(registrations.status, ['registered', 'waitlisted']),
          ))
        registeredEventIds = rows.map((row) => row.eventId)
      }
    }
  } catch {
    user = null
    role = null
    registeredEventIds = []
  }

  return <UniEventApp initialUser={user} initialRole={role} initialRegistered={registeredEventIds} />
}
