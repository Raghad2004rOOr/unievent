import 'server-only'

import { cookies } from 'next/headers'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const projectId = 'unievents-fc5fd'
const sessionCookieName = 'unievent_firebase_session'
const firebaseSigningKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export type AuthenticatedUser = {
  id: string
  name: string
  email: string
}

export async function verifyFirebaseIdToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, firebaseSigningKeys, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    })

    if (typeof payload.sub !== 'string' || !payload.sub || typeof payload.email !== 'string' || !payload.email) {
      return null
    }

    const exp = payload.exp
    if (typeof exp !== 'number') return null

    return {
      id: payload.sub,
      name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email,
      email: payload.email,
      exp,
    }
  } catch {
    return null
  }
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const token = (await cookies()).get(sessionCookieName)?.value
  if (!token) return null

  const user = await verifyFirebaseIdToken(token)
  if (!user) return null

  return { id: user.id, name: user.name, email: user.email }
}

export { sessionCookieName }
