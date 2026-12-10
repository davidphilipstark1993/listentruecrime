-- Unpublish the thin duplicate "murdaugh-murders" listing. The full listing for
-- Mandy Matney and Liz Farrell's show is "murdaugh-murders-podcast"; the stub had
-- no platforms, host or episode data. /podcasts/murdaugh-murders now redirects
-- permanently (next.config) to /podcasts/murdaugh-murders-podcast.
UPDATE podcasts
SET is_published = false
WHERE slug = 'murdaugh-murders';
