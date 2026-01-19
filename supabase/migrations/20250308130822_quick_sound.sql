/*
  # Company Management Policies

  1. Security
    - Enable RLS on companies table
    - Add policies for:
      - Admin can create and read companies
      - Users can read companies they belong to

  2. Changes
    - Enable RLS on companies table
    - Create policies for CRUD operations
*/

-- Enable RLS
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

-- Policy for users to read their company
CREATE POLICY "Users can read their company"
ON companies
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT companiesid
    FROM usuarios
    WHERE id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM usuarios u
    WHERE u.email = 'xportech'
    AND u.id = auth.uid()
  )
);