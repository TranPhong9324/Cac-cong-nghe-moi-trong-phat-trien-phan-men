-- Migration: Add discussion comments table and policies
BEGIN;

CREATE TABLE IF NOT EXISTS public.discussion_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  discussion_id UUID REFERENCES public.discussions(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.discussion_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS discussion_comments_select ON public.discussion_comments;
CREATE POLICY discussion_comments_select
  ON public.discussion_comments FOR SELECT
  USING ( true );

DROP POLICY IF EXISTS discussion_comments_insert ON public.discussion_comments;
CREATE POLICY discussion_comments_insert
  ON public.discussion_comments FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

DROP POLICY IF EXISTS discussion_comments_update ON public.discussion_comments;
CREATE POLICY discussion_comments_update
  ON public.discussion_comments FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

DROP POLICY IF EXISTS discussion_comments_delete ON public.discussion_comments;
CREATE POLICY discussion_comments_delete
  ON public.discussion_comments FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

DROP POLICY IF EXISTS discussion_comments_admin_update ON public.discussion_comments;
CREATE POLICY discussion_comments_admin_update
  ON public.discussion_comments FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

DROP POLICY IF EXISTS discussion_comments_admin_delete ON public.discussion_comments;
CREATE POLICY discussion_comments_admin_delete
  ON public.discussion_comments FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

ALTER PUBLICATION supabase_realtime ADD TABLE public.discussion_comments;

CREATE OR REPLACE FUNCTION public.update_discussion_stats()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.discussions
      SET comments_count = COALESCE(comments_count, 0) + 1,
          last_posted_at = NEW.created_at
      WHERE id = NEW.discussion_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.discussions
      SET comments_count = GREATEST(COALESCE(comments_count, 0) - 1, 0)
      WHERE id = OLD.discussion_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_discussion_comment_change ON public.discussion_comments;
CREATE TRIGGER on_discussion_comment_change
  AFTER INSERT OR DELETE ON public.discussion_comments
  FOR EACH ROW EXECUTE PROCEDURE public.update_discussion_stats();

COMMIT;
