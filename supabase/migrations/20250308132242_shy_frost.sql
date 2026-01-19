/*
  # Fix company permissions

  1. Security Changes
    - Enable RLS on companies table
    - Add policies for:
      - Admin can create companies
      - All authenticated users can read companies
      - Admin can update and delete companies

  2. Notes
    - Admin access is determined by checking if the user's email is 'xportech'
    - All authenticated users can read companies for registration purposes
    - Only admin can modify company data
*/

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow admin to create companies"
ON companies
FOR INSERT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.email = 'xportech'
    AND usuarios.id = auth.uid()
  )
);

CREATE POLICY "Allow all authenticated users to read companies"
ON companies
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow admin to update companies"
ON companies
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.email = 'xportech'
    AND usuarios.id = auth.uid()
  )
);

CREATE POLICY "Allow admin to delete companies"
ON companies
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.email = 'xportech'
    AND usuarios.id = auth.uid()
  )
);