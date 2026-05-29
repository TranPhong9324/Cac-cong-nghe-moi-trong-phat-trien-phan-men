-- Migration: Ensure profiles.role column exists
BEGIN;

-- Add `role` column if missing (default 'user')
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';

-- Optional: add a CHECK constraint if all existing values conform
-- This is safe only if role values are already 'user' or 'admin'.
-- ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
-- ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('user','admin'));

COMMIT;

-- Usage:
-- Run this migration first in Supabase SQL Editor, then run the discussions migration.
