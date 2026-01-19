/*
  # Add logo field to proforma table

  1. Changes
    - Add logo column to proforma table to store the logo URL
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'proforma' 
    AND column_name = 'logo'
  ) THEN
    ALTER TABLE proforma ADD COLUMN logo text;
  END IF;
END $$;