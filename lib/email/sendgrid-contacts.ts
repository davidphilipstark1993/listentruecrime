import { sanitizeEnv } from '@/lib/utils'

const API = 'https://api.sendgrid.com/v3/marketing'

function authHeaders() {
  return {
    Authorization: `Bearer ${sanitizeEnv(process.env.SENDGRID_API_KEY!)}`,
    'Content-Type': 'application/json',
  }
}

// Custom field names are shared by everything in the SendGrid account, hence the prefix.
const FIELD_NAMES = { source: 'ltc_source', utmSource: 'ltc_utm_source' } as const

export interface ContactOrigin {
  /** Which form they signed up through. */
  source?: string | null
  utmSource?: string | null
}

let fieldIds: Map<string, string> | null = null

/** SendGrid wants custom fields by ID, so look the names up (once per process), creating any that don't exist. */
async function customFields(origin: ContactOrigin): Promise<Record<string, string> | undefined> {
  const wanted = (Object.keys(FIELD_NAMES) as (keyof ContactOrigin)[]).filter(k => origin[k])
  if (!wanted.length) return undefined

  if (!fieldIds) {
    const res = await fetch(`${API}/field_definitions`, { headers: authHeaders() })
    if (!res.ok) throw new Error(`field_definitions ${res.status}`)
    const { custom_fields } = (await res.json()) as { custom_fields?: { id: string; name: string }[] }
    fieldIds = new Map((custom_fields ?? []).map(f => [f.name, f.id]))
  }
  const out: Record<string, string> = {}
  for (const key of wanted) {
    const name = FIELD_NAMES[key]
    if (!fieldIds.has(name)) {
      const res = await fetch(`${API}/field_definitions`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ name, field_type: 'Text' }),
      })
      if (!res.ok) throw new Error(`creating ${name}: ${res.status}`)
      fieldIds.set(name, ((await res.json()) as { id: string }).id)
    }
    out[fieldIds.get(name)!] = origin[key]!.slice(0, 100)
  }
  return out
}

/**
 * Upserts a contact into SendGrid Marketing Contacts. SendGrid's contact
 * upsert is processed asynchronously; the returned job_id is what we can
 * capture synchronously here (not a final contact id).
 *
 * `origin` is stored in custom fields. Those are best-effort: if SendGrid
 * won't take them, the contact is still added without them.
 */
export async function subscribeSendGrid(email: string, firstName?: string | null, origin: ContactOrigin = {}): Promise<string> {
  let fields: Record<string, string> | undefined
  try {
    fields = await customFields(origin)
  } catch (err) {
    console.error('SendGrid custom fields unavailable:', err)
  }

  const put = (custom_fields?: Record<string, string>) =>
    fetch(`${API}/contacts`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        list_ids: process.env.SENDGRID_LIST_ID ? [process.env.SENDGRID_LIST_ID] : undefined,
        contacts: [{ email, first_name: firstName || undefined, custom_fields }],
      }),
    })

  let res = await put(fields)
  if (res.status === 400 && fields) {
    console.error('SendGrid rejected the contact with custom fields, retrying without:', await res.text())
    fieldIds = null // the cached IDs may be out of date
    res = await put()
  }
  if (!res.ok) throw new Error(`SendGrid API error ${res.status}: ${await res.text()}`)
  const { job_id } = await res.json()
  return job_id as string
}

/**
 * Deletes a contact from SendGrid Marketing Contacts by email. Returns false
 * if SendGrid has no contact for that address. SendGrid processes the
 * delete asynchronously.
 */
export async function deleteSendGridContact(email: string): Promise<boolean> {
  const headers = {
    Authorization: `Bearer ${sanitizeEnv(process.env.SENDGRID_API_KEY!)}`,
    'Content-Type': 'application/json',
  }

  const search = await fetch('https://api.sendgrid.com/v3/marketing/contacts/search/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify({ emails: [email] }),
  })
  if (search.status === 404) return false
  if (!search.ok) throw new Error(`SendGrid API error ${search.status}: ${await search.text()}`)
  const { result } = await search.json()
  const contactId: string | undefined = result?.[email]?.contact?.id
  if (!contactId) return false

  const res = await fetch(`https://api.sendgrid.com/v3/marketing/contacts?ids=${encodeURIComponent(contactId)}`, {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) throw new Error(`SendGrid API error ${res.status}: ${await res.text()}`)
  return true
}
