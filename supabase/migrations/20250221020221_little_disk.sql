/*
  # Final storage policy fix

  1. Changes
    - Reset and recreate storage bucket with public access
    - Set up simplified policies for storage access
    - Remove all complex policy conditions
*/

-- Enable storage extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "storage" SCHEMA storage;

-- Drop existing bucket if it exists
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Update" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Delete" ON storage.objects;

-- Recreate the bucket with public access
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('images', 'images', true, 262144)
ON CONFLICT (id) DO UPDATE
SET 
  public = true,
  file_size_limit = 262144;

-- Create simplified policies
CREATE POLICY "Give public access to images"
ON storage.objects FOR SELECT
USING (bucket_id = 'images');

CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'images');

CREATE POLICY "Allow authenticated updates"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'images');

CREATE POLICY "Allow authenticated deletes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');