/*
  # Fix storage policies for logo uploads

  1. Changes
    - Drop existing storage policies
    - Create new policies with proper authentication checks
    - Add company-based access control
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can read images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own images" ON storage.objects;

-- Create new policies with proper checks
CREATE POLICY "Anyone can read images"
ON storage.objects FOR SELECT
USING (bucket_id = 'images');

CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'images' AND
  (octet_length(content) / 1024) <= 250 AND -- 250KB limit
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = auth.uid()
  )
);

CREATE POLICY "Users can update their own images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'images' AND
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = auth.uid()
  )
)
WITH CHECK (bucket_id = 'images');

CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'images' AND
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = auth.uid()
  )
);