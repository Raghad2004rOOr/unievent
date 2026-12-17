import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { sessionCookieName, verifyFirebaseIdToken } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

function isSameOrigin(request: Request) {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite === 'same-origin'

  const origin = request.headers.get('origin')
  return !!origin && origin === new URL(request.url).origin
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })

  const bodyText = await request.text()
  if (bodyText.length > 8192) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 })

  let body: unknown
  try {
    body = JSON.parse(bodyText)
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || !('idToken' in body) || typeof body.idToken !== 'string' || body.idToken.length > 6144) {
    return NextResponse.json({ error: 'Invalid session token.' }, { status: 400 })
  }

  const user = await verifyFirebaseIdToken(body.idToken)
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const maxAge = Math.min(3600, user.exp - Math.floor(Date.now() / 1000))
  if (maxAge <= 0) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const cookieStore = await cookies()
  cookieStore.set(sessionCookieName, body.idToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })

  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })

  const cookieStore = await cookies()
  cookieStore.delete(sessionCookieName)
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
