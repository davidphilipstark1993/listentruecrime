// One JSON object per line. This repository is public, so its Actions logs are
// too: log only operational facts (source, status, timings) — never figures,
// URLs, search queries or raw error text. Error text goes to growth_sources.
export interface LogFields {
  source?: string; status?: string; kind?: string; http?: number
  attempt?: number; wait_ms?: number; ms?: number; warnings?: number
}

export function log(event: string, fields: LogFields = {}): void {
  console.log(JSON.stringify({ ts: new Date().toISOString(), event, ...fields }))
}
