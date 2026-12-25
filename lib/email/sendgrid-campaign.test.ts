import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendNewsletterCampaignViaSendGrid } from './sendgrid-campaign'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('sendNewsletterCampaignViaSendGrid', () => {
  it('turns on open tracking and HTML-only click tracking in every batch', async () => {
    vi.stubEnv('SENDGRID_API_KEY', 'SG.test')
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response('', { status: 202 }))
    vi.stubGlobal('fetch', fetchMock)

    const recipients = Array.from({ length: 901 }, (_, i) => ({ email: `r${i}@example.com` }))
    await sendNewsletterCampaignViaSendGrid(
      { id: 'n1', title: 'Issue 1', html_content: '<p>Hi</p>', plain_text_content: 'Hi' },
      recipients,
    )

    expect(fetchMock).toHaveBeenCalledTimes(2)
    for (const [, init] of fetchMock.mock.calls) {
      expect(JSON.parse(init.body as string).tracking_settings).toEqual({
        click_tracking: { enable: true, enable_text: false },
        open_tracking: { enable: true },
      })
    }
  })
})
