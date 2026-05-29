-- Migration: Add discussions table and RLS policies
BEGIN;

CREATE TABLE IF NOT EXISTS public.discussions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'thao-luan',
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_pinned BOOLEAN DEFAULT FALSE,
  comments_count INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  last_posted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;

-- SELECT policy
DROP POLICY IF EXISTS discussions_select ON public.discussions;
CREATE POLICY discussions_select
  ON public.discussions FOR SELECT
  USING ( true );

-- INSERT policy: authenticated users can insert where author_id = auth.uid()
DROP POLICY IF EXISTS discussions_insert ON public.discussions;
CREATE POLICY discussions_insert
  ON public.discussions FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

-- UPDATE policy: authors can update their own discussions
DROP POLICY IF EXISTS discussions_update ON public.discussions;
CREATE POLICY discussions_update
  ON public.discussions FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

-- DELETE policy: authors can delete their own discussions
DROP POLICY IF EXISTS discussions_delete ON public.discussions;
CREATE POLICY discussions_delete
  ON public.discussions FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

-- Admin override policies
DROP POLICY IF EXISTS discussions_admin_update ON public.discussions;
CREATE POLICY discussions_admin_update
  ON public.discussions FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

DROP POLICY IF EXISTS discussions_admin_delete ON public.discussions;
CREATE POLICY discussions_admin_delete
  ON public.discussions FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

COMMIT;

-- Usage:
-- 1) In Supabase SQL Editor: paste and run this file.
-- 2) Or locally with psql (requires connection info):
--    psql "postgresql://<db_user>:<db_pass>@<db_host>:5432/<db_name>" -f 20260516_add_discussions.sql
