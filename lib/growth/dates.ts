// Reporting days are calendar dates in Europe/London; timestamps stay UTC.
// Search Console is the exception: Google reports in Pacific time.

const ukFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function ukDate(at: Date | string): string {
  return ukFormat.format(typeof at === 'string' ? new Date(at) : at)
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function dateRange(start: string, end: string): string[] {
  const out: string[] = []
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d)
  return out
}

/** Monday of the week containing `date`. */
export function weekStart(date: string): string {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
  return addDays(date, -((dow + 6) % 7))
}

export interface Window { key: string; start: string; end: string }

/** Current and immediately preceding windows, ending on the last complete day. */
export function reportWindows(end: string): Window[] {
  return [7, 28].flatMap(n => [
    { key: `${n}d`, start: addDays(end, 1 - n), end },
    { key: `${n}d_prev`, start: addDays(end, 1 - 2 * n), end: addDays(end, -n) },
  ])
}

/** The last `count` Monday–Sunday weeks that had finished by `today`, oldest first. */
export function completedWeeks(today: string, count: number): Window[] {
  const thisMonday = weekStart(today)
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(thisMonday, -7 * (count - i))
    return { key: `week:${start}`, start, end: addDays(start, 6) }
  })
}
