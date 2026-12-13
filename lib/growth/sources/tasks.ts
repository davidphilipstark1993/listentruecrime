import { addDays, ukDate } from '../dates'
import { fetchJson } from '../http'
import { SourceError, type CollectorResult } from '../types'
import { tallyDaily } from './database'

// Evidence that work shipped: pull requests merged to main, and the latest
// result of each scheduled job. Uses the workflow's own read-only token.
interface Pr { number: number; title: string; html_url: string; merged_at: string | null; updated_at: string; base: { ref: string } }
interface Run { name: string; conclusion: string | null; html_url: string; updated_at: string }

export async function collectTasks(now: Date): Promise<CollectorResult> {
  const token = process.env.GITHUB_TOKEN
  const repo = process.env.GITHUB_REPOSITORY
  if (!token || !repo) throw new SourceError('not_configured', 'GITHUB_TOKEN / GITHUB_REPOSITORY are only present inside GitHub Actions')
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  const opts = { source: 'tasks' }
  const to = addDays(ukDate(now), -1)
  const from = addDays(to, -62)

  const merged: Pr[] = []
  let reachedStart = false
  for (let page = 1; page <= 10 && !reachedStart; page++) {
    const prs = await fetchJson<Pr[]>(`https://api.github.com/repos/${repo}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=${page}`, { headers }, opts)
    merged.push(...prs.filter(p => p.merged_at && ukDate(p.merged_at) >= from))
    reachedStart = prs.length < 100 || ukDate(prs[prs.length - 1].updated_at) < from
  }
  const { workflow_runs } = await fetchJson<{ workflow_runs: Run[] }>(
    `https://api.github.com/repos/${repo}/actions/runs?branch=main&status=completed&per_page=100`, { headers }, opts)
  const jobs = new Map<string, Run>()
  for (const r of workflow_runs) if (!jobs.has(r.name)) jobs.set(r.name, r)

  merged.sort((a, b) => b.merged_at!.localeCompare(a.merged_at!))
  return {
    daily: tallyDaily('merged_changes', merged.map(p => ({ at: p.merged_at! })), from, to),
    range: { from, to }, dataFrom: from, dataThrough: to,
    warnings: reachedStart ? [] : ['More than 1,000 pull requests changed in the period; the list is incomplete'],
    detail: {
      merged: merged.slice(0, 60).map(p => ({ number: p.number, title: p.title, url: p.html_url, merged_at: p.merged_at })),
      jobs: Array.from(jobs.values(), r => ({ name: r.name, conclusion: r.conclusion, url: r.html_url, at: r.updated_at })),
    },
  }
}
