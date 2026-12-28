/**
 * `count` different items, starting from a random point (`seed` in [0, 1)) and
 * wrapping round. Over many page views every item is shown equally often,
 * whatever its position in the list.
 */
export function pickFairly<T>(items: T[], count: number, seed: number): T[] {
  if (!items.length) return []
  const start = Math.min(items.length - 1, Math.floor(seed * items.length))
  return Array.from({ length: Math.min(count, items.length) }, (_, i) => items[(start + i) % items.length])
}
