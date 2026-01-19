/*
  # Add reset password function

  1. New Functions
    - `reset_password`: Securely updates user password after validating reset token
      - Parameters:
        - p_user_id: User ID
        - p_token: Reset token
        - p_new_password: New password (will be hashed)
      - Returns: void
      - Throws error if token is invalid or expired

  2. Security
    - Function is accessible to public
    - Implements all necessary validation checks
*/

CREATE OR REPLACE FUNCTION reset_password(
  p_user_id uuid,
  p_token text,
  p_new_password text
) RETURNS void AS $$
DECLARE
  v_token_record RECORD;
  v_hashed_password text;
BEGIN
  -- Check token validity
  SELECT * INTO v_token_record
  FROM password_reset_tokens
  WHERE token = p_token
    AND user_id = p_user_id
    AND NOT used
    AND expires_at > CURRENT_TIMESTAMP;

  IF v_token_record IS NULL THEN
    RAISE EXCEPTION 'Token inválido ou expirado';
  END IF;

  -- Hash the new password using bcrypt
  v_hashed_password := crypt(p_new_password, gen_salt('bf'));

  -- Update the password
  UPDATE usuarios
  SET senha = v_hashed_password,
      first_access = false
  WHERE id = p_user_id;

  -- Mark token as used
  UPDATE password_reset_tokens
  SET used = true
  WHERE token = p_token;

  -- If we get here, everything succeeded
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;