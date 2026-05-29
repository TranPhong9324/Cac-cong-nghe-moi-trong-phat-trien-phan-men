-- Seed some discussion rows for testing (safe: only runs if table exists)
BEGIN;

DO $$
DECLARE
  author_id uuid;
BEGIN
  SELECT id INTO author_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='discussions') THEN
    -- Insert sample discussions if none exist
    IF (SELECT COUNT(*) FROM public.discussions) = 0 THEN
      INSERT INTO public.discussions (title, content, category, author_id, comments_count, views, is_pinned)
      VALUES
        ('Thông báo về bảo trì', 'Trang sẽ bảo trì vào tối nay.', 'thong-bao', author_id, 0, 123, true),
        ('Giới thiệu chức năng mới', 'Mô tả chức năng mới...', 'tin-tuc', author_id, 2, 45, false),
        ('Hỏi đáp về đăng chương', 'Làm thế nào để đăng chương?', 'hoi-dap', author_id, 5, 200, false),
        ('Thảo luận chung', 'Chào mọi người, mình muốn hỏi...', 'thao-luan', author_id, 1, 34, false);
    END IF;
  END IF;
END
$$;

COMMIT;

-- Usage: run after creating discussions table. This inserts sample rows only if none exist.
