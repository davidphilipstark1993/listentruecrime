-- 047: podcast verification (Phase 2, December 2026)
--
-- One row per catalogue listing recording what we could confirm about it and from where.
-- Applying this file changes no listing; scripts/podcast-verify/apply.ts fills it and
-- unpublishes listings it marks invalid, after writing a backup it can undo from.
--
-- Undo:  drop table if exists public.podcast_verification;
--        alter table public.podcast_feed_facts drop column if exists apple_episode_count,
--                                              drop column if exists itunes_type;

create table if not exists public.podcast_verification (
  podcast_id    uuid primary key references public.podcasts(id) on delete cascade,
  status        text not null check (status in (
                  'verified',              -- matched to the show's own feed and directory listing
                  'partially_verified',    -- the show exists, but not every detail is confirmed
                  'unable_to_verify',      -- no trustworthy source found; unpublished, in the review queue
                  'incorrectly_classified',-- a TV series, film or non-crime show listed as a podcast
                  'duplicate',             -- another listing for the same show; redirected to it
                  'invalid'                -- no such show; removed (410)
                )),
  media_type    text not null default 'podcast' check (media_type in ('podcast', 'tv', 'film', 'book', 'unknown')),
  reasons       text not null default '',
  duplicate_of  uuid references public.podcasts(id) on delete set null,
  evidence      jsonb not null default '{}'::jsonb,   -- feed URL, Apple id, match basis
  review_queue  boolean not null default false,
  checked_on    date not null default current_date,
  updated_at    timestamptz not null default now()
);

create index if not exists podcast_verification_status_idx on public.podcast_verification (status);
create index if not exists podcast_verification_queue_idx on public.podcast_verification (review_queue) where review_queue;

alter table public.podcast_verification enable row level security;
revoke all on public.podcast_verification from anon, authenticated;
grant all on public.podcast_verification to service_role;

-- Apple's episode count shows when a feed has been cut short (some hosts only publish
-- the most recent episodes), and itunes:type says whether a show is meant to be heard in order.
alter table public.podcast_feed_facts
  add column if not exists apple_episode_count integer,
  add column if not exists itunes_type text check (itunes_type in ('episodic', 'serial'));
