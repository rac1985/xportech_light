/*
  # Fix Company Creation Policies

  1. Changes
    - Add policy for admin to create companies
    - Add policy for admin to update companies
    - Add policy for admin to delete companies
*/

-- Enable RLS on companies table if not already enabled
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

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