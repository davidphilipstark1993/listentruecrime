import { describe, it, expect } from 'vitest'
import { buildPodcastMeta, fitSentences, generatedDescription } from './podcast-meta'

const base = {
  title: 'Example', short_description: null, description: null, host_name: null, producer: null,
  format_type: null, seo_title: null, meta_description: null, og_title: null, og_description: null,
  canonical_url: null, noindex: false, binge_factor: null, rating_stats: null,
}

describe('buildPodcastMeta', () => {
  it('generates neutral text from empty fields', () => {
    const m = buildPodcastMeta(base, 'example', 'https://x.test')
    expect(m.description).toBe('Example is a true crime podcast.')
    expect(m.canonical).toBe('https://x.test/podcasts/example')
    expect(m.robots).toBeUndefined()
  })
  it('uses host, producer and format only', () => {
    expect(generatedDescription({ ...base, host_name: 'A B', producer: 'Co', format_type: 'Serialized' }))
      .toBe('Example is a serialised true crime podcast, hosted by A B and produced by Co.')
  })
  it('lets editor fields win', () => {
    const m = buildPodcastMeta({ ...base, seo_title: 'T', meta_description: 'D', og_title: 'OT', canonical_url: 'https://y.test/z', noindex: true }, 'example', 'https://x.test')
    expect(m.title).toEqual({ absolute: 'T' })
    expect(m.description).toBe('D')
    expect(m.ogTitle).toBe('OT')
    expect(m.ogDescription).toBe('D')
    expect(m.canonical).toBe('https://y.test/z')
    expect(m.robots).toEqual({ index: false, follow: true })
  })
  it('does not use an audience note as the description when a full description exists', () => {
    const m = buildPodcastMeta({
      ...base, title: 'Casefile',
      short_description: 'Listeners who prefer documentary-style narration with zero filler.',
      description: 'An anonymous host delivers fully scripted episodes on criminal cases from around the world.',
    }, 'casefile', 'https://x.test')
    expect(m.description).toBe('Casefile review: An anonymous host delivers fully scripted episodes on criminal cases from around the world.')
  })
  it('keeps an ordinary short_description unchanged', () => {
    const m = buildPodcastMeta({ ...base, short_description: 'Covers one Florida case in forensic detail.', description: 'Long text.' }, 'x', 'https://x.test')
    expect(m.description).toBe('Covers one Florida case in forensic detail.')
  })
  it('adds Binge Factor and listener ratings when those scores exist', () => {
    const m = buildPodcastMeta({
      ...base,
      title: 'Bear Brook',
      binge_factor: 9,
      short_description: 'A forensic cold-case investigation with a scientific payoff.',
      rating_stats: { podcast_id: '1', rating_count: 12, avg_overall: 4.6, avg_storytelling: null, avg_research: null, avg_host_quality: null, avg_production: null, avg_binge_factor: null, avg_factual_accuracy: null },
    }, 'bear-brook', 'https://x.test')
    expect(m.title).toBe('Bear Brook Review: Binge Factor 9/10')
    expect(m.description).toContain('Binge Factor 9/10')
    expect(m.description).toContain('listener rating 4.6/5')
    expect(m.description.length).toBeLessThanOrEqual(160)
  })
  it('does not invent a listener rating when nobody has rated the show', () => {
    const m = buildPodcastMeta({ ...base, title: 'Bear Brook', binge_factor: 9 }, 'bear-brook', 'https://x.test')
    expect(m.description).toContain('Binge Factor 9/10')
    expect(m.description).not.toContain('listener rating')
  })
})

describe('fitSentences', () => {
  it('returns short text unchanged', () => {
    expect(fitSentences('One. Two.')).toBe('One. Two.')
  })
  it('cuts at a sentence boundary, never mid-sentence', () => {
    const t = 'First sentence is here. ' + 'Second sentence goes on and on '.repeat(8) + 'end.'
    expect(fitSentences(t, 60)).toBe('First sentence is here.')
  })
  it('falls back to a word-boundary cut with an ellipsis', () => {
    const out = fitSentences('word '.repeat(60).trim(), 30)
    expect(out.length).toBeLessThanOrEqual(30)
    expect(out.endsWith('…')).toBe(true)
  })
})
