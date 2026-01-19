/*
  # Update Password Reset Tokens Policies

  1. Security Changes
    - Enable RLS on password_reset_tokens table
    - Add policies to allow:
      - Any user to perform any operation on tokens
      - Completely open access for all operations

  2. Changes
    - Enable RLS
    - Add universal access policies for all operations
*/

-- Enable RLS
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Remove any existing policies
DROP POLICY IF EXISTS "Anyone can create reset tokens" ON password_reset_tokens;
DROP POLICY IF EXISTS "Users can read their own reset tokens" ON password_reset_tokens;
DROP POLICY IF EXISTS "Users can update their own reset tokens" ON password_reset_tokens;

-- Create new universal access policies
CREATE POLICY "Universal select access"
ON password_reset_tokens
FOR SELECT
TO public
USING (true);

CREATE POLICY "Universal insert access"
ON password_reset_tokens
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Universal update access"
ON password_reset_tokens
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

CREATE POLICY "Universal delete access"
ON password_reset_tokens
FOR DELETE
TO public
USING (true);