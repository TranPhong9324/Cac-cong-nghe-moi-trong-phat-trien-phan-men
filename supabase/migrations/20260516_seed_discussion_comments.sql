-- Seed sample comments for discussion threads
BEGIN;

DO $$
DECLARE
  discussion_id uuid;
  author_id uuid;
BEGIN
  SELECT id INTO author_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='discussion_comments') THEN
    -- Thông báo về bảo trì
    SELECT id INTO discussion_id FROM public.discussions WHERE title = 'Thông báo về bảo trì' LIMIT 1;
    IF discussion_id IS NOT NULL THEN
      INSERT INTO public.discussion_comments (discussion_id, author_id, content)
      SELECT discussion_id, author_id, 'Cảm ơn đã cập nhật thông tin.'
      WHERE author_id IS NOT NULL;
    END IF;

    -- Hỏi đáp về đăng chương
    SELECT id INTO discussion_id FROM public.discussions WHERE title = 'Hỏi đáp về đăng chương' LIMIT 1;
    IF discussion_id IS NOT NULL THEN
      INSERT INTO public.discussion_comments (discussion_id, author_id, content)
      SELECT discussion_id, author_id, 'Bạn vào trang tạo/chỉnh sửa rồi đăng từng chương nhé.'
      WHERE author_id IS NOT NULL;
    END IF;
  END IF;
END
$$;

COMMIT;
