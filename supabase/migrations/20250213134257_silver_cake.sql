/*
  # Add companiesid to proforma table

  1. Changes
    - Add companiesid column to proforma table
    - Add foreign key constraint to companies table
    - Update RLS policies to filter by company

  2. Security
    - Enable RLS on proforma table
    - Add policy for users to manage proformas within their company
*/

-- Add companiesid column
ALTER TABLE proforma 
ADD COLUMN IF NOT EXISTS companiesid uuid REFERENCES companies(id);

-- Enable RLS if not already enabled
ALTER TABLE proforma ENABLE ROW LEVEL SECURITY;

-- Create or replace the RLS policy
DROP POLICY IF EXISTS "Users can manage proformas within their company" ON proforma;

CREATE POLICY "Users can manage proformas within their company"
  ON proforma
  FOR ALL
  TO authenticated
  USING (
    companiesid IN (
      SELECT companiesid 
      FROM usuarios 
      WHERE id = auth.uid()
    )
  );