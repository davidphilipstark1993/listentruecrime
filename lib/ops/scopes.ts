// Kept apart from tokens.ts so the admin form can list them without pulling
// server code into the browser.
export const SCOPES = {
  'reports:read': 'Read revenue, inventory, pipeline and weekly report figures',
  'sales:write': 'See, add and update prospects, and log conversations',
  'sales:send': 'Send one sales email at a time, within the daily limit',
  'campaigns:launch': 'Launch campaigns that have already been paid for',
  'content:draft': 'Add unpublished podcast drafts and newsletter picks for review',
} as const
export type Scope = keyof typeof SCOPES
export const SCOPE_KEYS = Object.keys(SCOPES) as [Scope, ...Scope[]]
