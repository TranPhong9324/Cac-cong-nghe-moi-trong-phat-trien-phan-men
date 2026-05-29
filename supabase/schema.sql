-- Drop existing triggers and functions first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TRIGGER IF EXISTS on_favorite_change ON public.favorites;
DROP FUNCTION IF EXISTS public.update_book_favorite_count();

-- Drop existing tables to start fresh
DROP TABLE IF EXISTS public.favorites CASCADE;
DROP TABLE IF EXISTS public.comments CASCADE;
DROP TABLE IF EXISTS public.book_genres CASCADE;
DROP TABLE IF EXISTS public.genres CASCADE;
DROP TABLE IF EXISTS public.chapters CASCADE;
DROP TABLE IF EXISTS public.books CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Clean up any old tables that might exist from previous schemas
DROP TABLE IF EXISTS public.story_genres CASCADE;
DROP TABLE IF EXISTS public.stories CASCADE;

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Set up Row Level Security (RLS) for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone."
  ON public.profiles FOR SELECT
  USING ( true );

CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );

CREATE POLICY "Users can update own profile."
  ON public.profiles FOR UPDATE
  USING ( auth.uid() = id );

-- Create trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    new.id, 
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Create books table
CREATE TABLE public.books (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  cover_image TEXT,
  description TEXT,
  alt_titles TEXT,
  sensitive_content BOOLEAN DEFAULT FALSE,
  original_author TEXT,
  illustrator TEXT,
  discussion_topic TEXT,
  book_type TEXT DEFAULT 'translated',
  translation_group TEXT,
  notes TEXT,
  status TEXT DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'completed', 'paused')),
  view_count INTEGER DEFAULT 0,
  favorite_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Books are viewable by everyone."
  ON public.books FOR SELECT
  USING ( true );

CREATE POLICY "Authenticated users can create books."
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

CREATE POLICY "Authors can update their own books."
  ON public.books FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Authors can delete their own books."
  ON public.books FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

-- Admin policies for books
CREATE POLICY "Admins can update any book."
  ON public.books FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

CREATE POLICY "Admins can delete any book."
  ON public.books FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

-- Create discussions table
CREATE TABLE public.discussions (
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

CREATE POLICY "Discussions are viewable by everyone."
  ON public.discussions FOR SELECT
  USING ( true );

CREATE POLICY "Authenticated users can create discussions."
  ON public.discussions FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

CREATE POLICY "Authors can update their own discussions."
  ON public.discussions FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Authors can delete their own discussions."
  ON public.discussions FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Admins can update any discussion."
  ON public.discussions FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

CREATE POLICY "Admins can delete any discussion."
  ON public.discussions FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

-- Create discussion_comments table
CREATE TABLE public.discussion_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  discussion_id UUID REFERENCES public.discussions(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.discussion_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Discussion comments are viewable by everyone."
  ON public.discussion_comments FOR SELECT
  USING ( true );

CREATE POLICY "Authenticated users can insert discussion comments."
  ON public.discussion_comments FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

CREATE POLICY "Users can update their own discussion comments."
  ON public.discussion_comments FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Users can delete their own discussion comments."
  ON public.discussion_comments FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Admins can update any discussion comment."
  ON public.discussion_comments FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

CREATE POLICY "Admins can delete any discussion comment."
  ON public.discussion_comments FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

-- Enable Realtime for discussion comments
ALTER PUBLICATION supabase_realtime ADD TABLE public.discussion_comments;

-- Keep discussion stats in sync when comments change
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

CREATE TRIGGER on_discussion_comment_change
  AFTER INSERT OR DELETE ON public.discussion_comments
  FOR EACH ROW EXECUTE PROCEDURE public.update_discussion_stats();


-- Create chapters table
CREATE TABLE public.chapters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  chapter_number NUMERIC NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(book_id, chapter_number)
);

ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chapters are viewable by everyone."
  ON public.chapters FOR SELECT
  USING ( true );

CREATE POLICY "Authors can create chapters for their books."
  ON public.chapters FOR INSERT
  TO authenticated
  WITH CHECK ( 
    EXISTS (
      SELECT 1 FROM books 
      WHERE books.id = book_id 
      AND books.author_id = auth.uid()
    ) 
  );

CREATE POLICY "Authors can update chapters for their books."
  ON public.chapters FOR UPDATE
  TO authenticated
  USING ( 
    EXISTS (
      SELECT 1 FROM books 
      WHERE books.id = book_id 
      AND books.author_id = auth.uid()
    ) 
  );

CREATE POLICY "Authors can delete chapters for their books."
  ON public.chapters FOR DELETE
  TO authenticated
  USING ( 
    EXISTS (
      SELECT 1 FROM books 
      WHERE books.id = book_id 
      AND books.author_id = auth.uid()
    ) 
  );

-- Create genres table
CREATE TABLE public.genres (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Genres are viewable by everyone."
  ON public.genres FOR SELECT
  USING ( true );

CREATE POLICY "Only admins can insert genres."
  ON public.genres FOR INSERT
  TO authenticated
  WITH CHECK ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

CREATE POLICY "Only admins can update genres."
  ON public.genres FOR UPDATE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );

CREATE POLICY "Only admins can delete genres."
  ON public.genres FOR DELETE
  TO authenticated
  USING ( EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') );


-- Create book_genres table
CREATE TABLE public.book_genres (
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  genre_id UUID REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, genre_id)
);

ALTER TABLE public.book_genres ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Book genres are viewable by everyone."
  ON public.book_genres FOR SELECT
  USING ( true );

CREATE POLICY "Authors can manage genres for their books."
  ON public.book_genres FOR ALL
  TO authenticated
  USING ( 
    EXISTS (
      SELECT 1 FROM books 
      WHERE books.id = book_id 
      AND books.author_id = auth.uid()
    ) 
  );

-- Create comments table
CREATE TABLE public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE CASCADE, -- Can be null if it's a book comment
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments are viewable by everyone."
  ON public.comments FOR SELECT
  USING ( true );

CREATE POLICY "Authenticated users can insert comments."
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK ( auth.uid() = author_id );

CREATE POLICY "Users can update their own comments."
  ON public.comments FOR UPDATE
  TO authenticated
  USING ( auth.uid() = author_id );

CREATE POLICY "Users can delete their own comments."
  ON public.comments FOR DELETE
  TO authenticated
  USING ( auth.uid() = author_id );

-- Enable Realtime for comments
ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;

-- Create favorites table
CREATE TABLE public.favorites (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, book_id)
);

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own favorites."
  ON public.favorites FOR SELECT
  TO authenticated
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can manage their own favorites."
  ON public.favorites FOR ALL
  TO authenticated
  USING ( auth.uid() = user_id );

-- Update favorites count trigger on books
CREATE OR REPLACE FUNCTION public.update_book_favorite_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.books SET favorite_count = favorite_count + 1 WHERE id = NEW.book_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.books SET favorite_count = favorite_count - 1 WHERE id = OLD.book_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_favorite_change
  AFTER INSERT OR DELETE ON public.favorites
  FOR EACH ROW EXECUTE PROCEDURE public.update_book_favorite_count();

-- Create public storage bucket for covers
-- NOTE: You might need to do this manually in the Supabase Dashboard if Storage is not fully supported by these SQL queries
INSERT INTO storage.buckets (id, name, public) VALUES ('covers', 'covers', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Covers are viewable by everyone."
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'covers' );

CREATE POLICY "Authenticated users can upload covers."
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK ( bucket_id = 'covers' );

CREATE POLICY "Users can update their own covers."
  ON storage.objects FOR UPDATE
  TO authenticated
  USING ( bucket_id = 'covers' AND auth.uid() = owner );

CREATE POLICY "Users can delete their own covers."
  ON storage.objects FOR DELETE
  TO authenticated
  USING ( bucket_id = 'covers' AND auth.uid() = owner );
