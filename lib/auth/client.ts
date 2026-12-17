'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import type { User } from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyD63pgebEGyHaZuV7n5HpnSwLhr5HeTaSc',
  authDomain: 'unievents-fc5fd.firebaseapp.com',
  projectId: 'unievents-fc5fd',
  appId: '1:739435139202:web:9a62a5789d383f9ba2249b',
}

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig)
export const firebaseAuth = getAuth(firebaseApp)

export async function establishFirebaseSession(user: User) {
  const idToken = await user.getIdToken()
  const response = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  })

  if (!response.ok) throw new Error('Unable to establish a secure session.')
}

export async function clearFirebaseSession() {
  const response = await fetch('/api/auth/session', { method: 'DELETE' })
  if (!response.ok) throw new Error('Unable to clear the secure session.')
}
