import { supabasePublic } from '@/lib/supabase/public'

export async function getPodcastCount() {
  const { count } = await supabasePublic
    .from('podcasts')
    .select('*', { count: 'exact', head: true })
    .eq('is_published', true)
  return count ?? 0
}

/** Exact count for display, e.g. 572 or 1,204. */
export function exactPodcastCount(count: number) {
  return count.toLocaleString('en-GB')
}

/** Rounded-down count with a plus, e.g. 550+, for page titles that shouldn't change daily. */
export function roundedPodcastCount(count: number) {
  if (count < 100) return `${count}`
  const floor = count < 1000 ? 50 : 100
  return `${Math.floor(count / floor) * floor}+`
}
