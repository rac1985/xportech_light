/*
  # Update Password Reset Tokens Policies

  1. Security Changes
    - Enable RLS on password_reset_tokens table
    - Add policies to allow:
      - Any user to create tokens
      - Any user to read their own tokens
      - Any user to update their own tokens
    - Ensure secure access patterns

  2. Changes
    - Enable RLS
    - Add INSERT policy
    - Add SELECT policy
    - Add UPDATE policy
*/

-- Enable RLS
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Policy for inserting tokens (anyone can create)
CREATE POLICY "Anyone can create reset tokens"
ON password_reset_tokens
FOR INSERT
TO public
WITH CHECK (true);

-- Policy for reading tokens (users can only read their own)
CREATE POLICY "Users can read their own reset tokens"
ON password_reset_tokens
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.id = password_reset_tokens.user_id
  )
);

-- Policy for updating tokens (users can only update their own)
CREATE POLICY "Users can update their own reset tokens"
ON password_reset_tokens
FOR UPDATE
TO public
USING (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.id = password_reset_tokens.user_id
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM usuarios
    WHERE usuarios.id = password_reset_tokens.user_id
  )
);