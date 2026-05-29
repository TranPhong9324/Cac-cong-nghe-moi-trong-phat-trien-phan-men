-- Add metadata columns for extended create-book form
ALTER TABLE public.books
ADD COLUMN IF NOT EXISTS alt_titles TEXT,
ADD COLUMN IF NOT EXISTS sensitive_content BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS original_author TEXT,
ADD COLUMN IF NOT EXISTS illustrator TEXT,
ADD COLUMN IF NOT EXISTS discussion_topic TEXT,
ADD COLUMN IF NOT EXISTS book_type TEXT DEFAULT 'translated',
ADD COLUMN IF NOT EXISTS translation_group TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT;
