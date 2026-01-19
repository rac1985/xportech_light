/*
  # Update incoterms column structure

  1. Changes
    - Rename column 'code' to 'incoterm' in incoterms table
    - Update existing data to maintain consistency

  2. Security
    - Maintains existing RLS policies
*/

-- Rename the column safely
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'incoterms' 
    AND column_name = 'code'
  ) THEN
    ALTER TABLE incoterms RENAME COLUMN code TO incoterm;
  END IF;
END $$;

-- Update existing data if needed
UPDATE incoterms 
SET incoterm = CASE 
  WHEN incoterm = 'FOB' THEN 'FOB'
  WHEN incoterm = 'CIF' THEN 'CIF'
  WHEN incoterm = 'CFR' THEN 'CFR'
  WHEN incoterm = 'EXW' THEN 'EXW'
  ELSE incoterm
END;

-- Drop the description column if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'incoterms' 
    AND column_name = 'description'
  ) THEN
    ALTER TABLE incoterms DROP COLUMN description;
  END IF;
END $$;