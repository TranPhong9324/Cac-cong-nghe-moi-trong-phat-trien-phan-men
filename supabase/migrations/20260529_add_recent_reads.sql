-- Migration: add recent_reads table to track per-user recently read chapters
-- Run in Supabase SQL editor or with psql / supabase CLI.

BEGIN;

CREATE TABLE IF NOT EXISTS public.recent_reads (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  chapter_number NUMERIC,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, book_id)
);

ALTER TABLE public.recent_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their recent reads"
  ON public.recent_reads FOR ALL
  TO authenticated
  USING ( auth.uid() = user_id )
  WITH CHECK ( auth.uid() = user_id );

-- Enable realtime for recent_reads if the publication exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.recent_reads';
  END IF;
END
$$;

COMMIT;

-- End migration
