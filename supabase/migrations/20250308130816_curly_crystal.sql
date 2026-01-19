/*
  # User Management Policies

  1. Security
    - Enable RLS on usuarios table
    - Add policies for:
      - Admin can create users
      - Users can read their own data
      - Users can update their own password and first_access status
      - Admin can read all users

  2. Changes
    - Enable RLS on usuarios table
    - Create policies for CRUD operations
*/

-- Enable RLS
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Policy for admin to create users
CREATE POLICY "Admin can create users"
ON usuarios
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

-- Policy for users to read their own data
CREATE POLICY "Users can read own data"
ON usuarios
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM usuarios u
    WHERE u.email = 'xportech'
    AND u.id = auth.uid()
  )
);

-- Policy for users to update their own password and first_access
CREATE POLICY "Users can update own data"
ON usuarios
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Policy for admin to read all users
CREATE POLICY "Admin can read all users"
ON usuarios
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