import { createSign } from 'crypto'
import { fetchJson } from './http'
import { SourceError } from './types'

// Service-account sign-in. Each caller asks for exactly one narrow scope.
export const SCOPES = {
  searchConsole: 'https://www.googleapis.com/auth/webmasters.readonly',
  analytics: 'https://www.googleapis.com/auth/analytics.readonly',
  // Sheets API only: the account can open nothing but files shared with it.
  sheets: 'https://www.googleapis.com/auth/spreadsheets',
} as const

const b64 = (v: string) => Buffer.from(v).toString('base64url')

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim())
}

export function parseServiceAccount(raw: string | undefined): { client_email: string; private_key: string } {
  if (!raw?.trim()) {
    throw new SourceError('not_configured', 'Google access not granted: the GOOGLE_SERVICE_ACCOUNT_KEY repository secret is not set')
  }
  try {
    const key = JSON.parse(raw)
    if (key.client_email && key.private_key) return key
  } catch { /* handled below; never echo the value */ }
  throw new SourceError('permission', 'GOOGLE_SERVICE_ACCOUNT_KEY is not a valid service-account JSON key')
}

export async function googleToken(scope: string, source: string): Promise<string> {
  const key = parseServiceAccount(process.env.GOOGLE_SERVICE_ACCOUNT_KEY)
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({
    iss: key.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }))}`
  const assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`
  const res = await fetchJson<{ access_token?: string }>('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
  }, { source })
  if (!res.access_token) throw new SourceError('invalid_response', 'Google returned no access token')
  return res.access_token
}
