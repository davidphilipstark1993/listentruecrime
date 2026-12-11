import { describe, expect, it } from 'vitest'
import { rankSimilar } from './similar'

const p = (slug: string, case_types: string[], country = 'US', format_type = 'Episodic') => ({ slug, case_types, country, format_type })

describe('rankSimilar', () => {
  const source = p('src', ['Murder', 'Cold Case'], 'UK', 'Serialized')

  it('puts closer matches first, regardless of input order', () => {
    const out = rankSimilar(source, [p('one-type', ['Murder']), p('both-types', ['Murder', 'Cold Case']), p('one-type-uk', ['Murder'], 'UK')])
    expect(out.map(x => x.slug)).toEqual(['both-types', 'one-type-uk', 'one-type'])
  })

  it('never returns the source podcast', () => {
    expect(rankSimilar(source, [source, p('x', ['Murder'])]).map(x => x.slug)).toEqual(['x'])
  })

  it('is stable for a page but spreads ties differently across pages', () => {
    const ties = Array.from({ length: 30 }, (_, i) => p(`show-${i}`, ['Murder']))
    const a = rankSimilar(p('page-a', ['Murder']), ties).slice(0, 6).map(x => x.slug)
    expect(rankSimilar(p('page-a', ['Murder']), [...ties].reverse()).slice(0, 6).map(x => x.slug)).toEqual(a)
    const b = rankSimilar(p('page-b', ['Murder']), ties).slice(0, 6).map(x => x.slug)
    expect(b).not.toEqual(a)
  })
})
