/*
  # Fix Companies Listing Policies

  1. Changes
    - Add policy for reading companies data
    - Ensure all users can view companies list
*/

-- Enable RLS on companies table if not already enabled
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Policy for reading companies data
CREATE POLICY "Anyone can view companies"
ON companies
FOR SELECT
TO authenticated
USING (true);

-- Policy for admin to create companies
CREATE POLICY "Admin can create companies"
ON companies
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM usuarios u 
    WHERE u.email = 'xportech' 
    AND u.id = auth.uid()
  )
);

-- Policy for admin to update companies
CREATE POLICY "Admin can update companies"
ON companies
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM usuarios u 
    WHERE u.email = 'xportech' 
    AND u.id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM usuarios u 
    WHERE u.email = 'xportech' 
    AND u.id = auth.uid()
  )
);

-- Policy for admin to delete companies
CREATE POLICY "Admin can delete companies"
ON companies
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM usuarios u 
    WHERE u.email = 'xportech' 
    AND u.id = auth.uid()
  )
);