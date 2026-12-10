import { describe, it, expect } from 'vitest'
import type { BlogPost } from '@/lib/blog'
import { getDocumentaryCollections, postInCollection, DOCUMENTARY_COLLECTIONS } from './documentary-collections'

const post = (slug: string, tags: string[], screen?: string): BlogPost =>
  ({ slug, title: slug, date: '2026-01-01', description: '', category: 'Deep Dives', tags, screen, content: '' } as unknown as BlogPost)

const byId = (id: string) => DOCUMENTARY_COLLECTIONS.find(c => c.id === id)!

describe('documentary collections', () => {
  it('matches tags case-insensitively', () => {
    expect(postInCollection(post('a', ['missing persons']), byId('missing-persons'))).toBe(true)
    expect(postInCollection(post('b', ['Missing persons']), byId('missing-persons'))).toBe(true)
  })

  it('puts non-Netflix titles and cross-platform Netflix titles in Beyond Netflix', () => {
    const c = byId('beyond-netflix')
    expect(postInCollection(post('a', ['TV documentary'], 'Hulu documentary'), c)).toBe(true)
    expect(postInCollection(post('b', ['Netflix', 'Hulu'], 'Netflix documentary'), c)).toBe(true)
    expect(postInCollection(post('c', ['Netflix'], 'Netflix documentary'), c)).toBe(false)
  })

  it('hides collections below the minimum size', () => {
    const posts = [post('a', ['Courtroom']), post('b', ['Courtroom']), post('c', ['Cults'])]
    expect(getDocumentaryCollections(posts, 2).map(g => g.collection.id)).toEqual(['courtroom'])
    expect(getDocumentaryCollections(posts, 3)).toEqual([])
  })
})
