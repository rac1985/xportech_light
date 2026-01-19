/*
  # Fix Company Policies

  1. Changes
    - Update company policies to allow proper listing
    - Add policy for admin to list all companies
*/

-- Policy for admin to list all companies
CREATE POLICY "Admin can list all companies"
ON companies
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM usuarios u 
    WHERE u.email = 'xportech' 
    AND u.id = auth.uid()
  )
);