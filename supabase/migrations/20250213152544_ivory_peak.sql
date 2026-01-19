/*
  # Update proforma table incoterm structure

  1. Changes
    - Add incoterm column to proforma table
    - Copy data from incotermsid to incoterm
    - Drop incotermsid column
*/

-- Add new incoterm column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'proforma' 
    AND column_name = 'incoterm'
  ) THEN
    ALTER TABLE proforma ADD COLUMN incoterm text;
  END IF;
END $$;

-- Copy data from incotermsid to incoterm
UPDATE proforma p
SET incoterm = i.incoterm
FROM incoterms i
WHERE p.incotermsid = i.id;

-- Drop incotermsid column if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'proforma' 
    AND column_name = 'incotermsid'
  ) THEN
    ALTER TABLE proforma DROP COLUMN incotermsid;
  END IF;
END $$;