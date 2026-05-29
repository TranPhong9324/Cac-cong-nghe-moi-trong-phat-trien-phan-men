-- Migration: map legacy book statuses and restrict to (ongoing, completed, paused)
-- This migration only updates the `books` table status values and constraint.
-- Run in your Supabase SQL editor or with psql / supabase CLI.

BEGIN;

-- 1) Convert legacy status values to the new set
UPDATE public.books SET status = 'completed' WHERE status = 'published';
UPDATE public.books SET status = 'ongoing' WHERE status = 'draft';

-- 2) Update the check constraint to allow only the three statuses
ALTER TABLE public.books DROP CONSTRAINT IF EXISTS books_status_check;
ALTER TABLE public.books ADD CONSTRAINT books_status_check CHECK (
  status IN ('ongoing', 'completed', 'paused')
);

-- 3) Ensure default is 'ongoing'
ALTER TABLE public.books ALTER COLUMN status SET DEFAULT 'ongoing';

COMMIT;

-- End migration
