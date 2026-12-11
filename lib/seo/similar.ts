// "If you liked this, try…" fill on podcast pages. Ordering the case-type
// matches by binge_factor gave every page the same handful of top shows, so
// hundreds of podcast pages had no internal link from any indexable page.
// Rank by how closely each show matches instead, with a stable per-page
// tiebreak so equally close matches are spread across the catalogue.

type SimilarFacets = {
  slug: string
  case_types: string[] | null
  country: string | null
  format_type: string | null
}

// FNV-1a: a stable number per (page, candidate) pair, so picks don't shuffle between renders.
function pairHash(a: string, b: string): number {
  let h = 2166136261
  const key = `${a}|${b}`
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Closest matches first: shared case types, then same country, then same format. */
export function rankSimilar<T extends SimilarFacets>(source: SimilarFacets, candidates: T[]): T[] {
  const types = new Set(source.case_types ?? [])
  const score = (p: T) =>
    (p.case_types ?? []).filter(t => types.has(t)).length * 2
    + (source.country && p.country === source.country ? 1 : 0)
    + (source.format_type && p.format_type === source.format_type ? 1 : 0)
  return candidates
    .filter(p => p.slug !== source.slug)
    .map(p => ({ p, s: score(p), h: pairHash(source.slug, p.slug) }))
    .sort((a, b) => b.s - a.s || a.h - b.h)
    .map(x => x.p)
}
