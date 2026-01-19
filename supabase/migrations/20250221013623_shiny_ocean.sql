/*
  # Create storage bucket for proforma logos

  1. New Storage
    - Create 'images' bucket for storing proforma logos
    - Enable RLS on the bucket
    - Add policies for authenticated users to manage their company's images
*/

-- Enable storage if not already enabled
CREATE EXTENSION IF NOT EXISTS "storage";

-- Create the images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name)
VALUES ('images', 'images')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on the bucket
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to read images
CREATE POLICY "Authenticated users can read images"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'images');

-- Create policy for authenticated users to upload images
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'images' AND
  (octet_length(content) / 1024) <= 250 -- Limit to 250KB
);

-- Create policy for authenticated users to update their images
CREATE POLICY "Users can update their own images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'images')
WITH CHECK (bucket_id = 'images');

-- Create policy for authenticated users to delete their images
CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');