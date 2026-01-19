/*
  # Fix storage bucket and policies setup

  1. Changes
    - Ensure storage extension is enabled
    - Recreate bucket with proper settings
    - Set up public policies for storage access
*/

-- Enable storage extension
CREATE EXTENSION IF NOT EXISTS "storage" SCHEMA storage;

-- Recreate the bucket (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO UPDATE
SET public = true;

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can read images" ON storage.objects;
DROP POLICY IF EXISTS "Any authenticated user can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Any authenticated user can update images" ON storage.objects;
DROP POLICY IF EXISTS "Any authenticated user can delete images" ON storage.objects;

-- Create new policies with public access
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'images');

CREATE POLICY "Authenticated Upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'images' AND
  (octet_length(content) / 1024) <= 250
);

CREATE POLICY "Authenticated Update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'images');

CREATE POLICY "Authenticated Delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');