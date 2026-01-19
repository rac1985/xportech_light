/*
  # Add total column to proforma table

  1. Changes
    - Add `total` column to `proforma` table
    - Set default value to 0
    - Update existing rows to set total equal to totalincoterm

  2. Notes
    - The total column will store the same value as totalincoterm
    - This ensures data consistency and provides a dedicated column for the total value
*/

DO $$ 
BEGIN
  -- Add total column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'proforma' AND column_name = 'total'
  ) THEN
    ALTER TABLE proforma ADD COLUMN total numeric DEFAULT 0;
    
    -- Update existing rows to set total equal to totalincoterm
    UPDATE proforma SET total = totalincoterm;
  END IF;
END $$;