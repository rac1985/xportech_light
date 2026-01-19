/*
  # Update storage policies for public access

  1. Changes
    - Drop existing restrictive policies
    - Create new policies that allow all authenticated users to manage images
    - Remove company and user-specific checks
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can read images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own images" ON storage.objects;

-- Create new open policies
CREATE POLICY "Anyone can read images"
ON storage.objects FOR SELECT
USING (bucket_id = 'images');

CREATE POLICY "Any authenticated user can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'images' AND
  (octet_length(content) / 1024) <= 250 -- Keep 250KB limit
);

CREATE POLICY "Any authenticated user can update images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'images')
WITH CHECK (bucket_id = 'images');

CREATE POLICY "Any authenticated user can delete images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');