import { supabasePublic } from '@/lib/supabase/public'

export async function getPodcastCount() {
  const { count } = await supabasePublic
    .from('podcasts')
    .select('*', { count: 'exact', head: true })
    .eq('is_published', true)
  return count ?? 0
}

/** The exact count, for places that re-render as shows are published (e.g. "1,204"). */
export function exactPodcastCount(count: number) {
  return count.toLocaleString('en-GB')
}

export function roundedPodcastCount(count: number) {
  if (count < 100) return `${count}`
  const floor = count < 1000 ? 50 : 100
  return `${Math.floor(count / floor) * floor}+`
}
