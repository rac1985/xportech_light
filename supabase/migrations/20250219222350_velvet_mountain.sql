/*
  # Rename company_id to companiesid in usuarios table

  1. Changes
    - Rename column `company_id` to `companiesid` in `usuarios` table
    - Update foreign key constraint to maintain referential integrity
*/

DO $$ 
BEGIN
  -- Rename the column if it exists
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'usuarios' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE usuarios RENAME COLUMN company_id TO companiesid;
  END IF;
END $$;