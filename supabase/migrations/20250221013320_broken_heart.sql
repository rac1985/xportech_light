/*
  # Update prof_products RLS policies

  1. Security
    - Enable RLS on prof_products table
    - Add policy for authenticated users to manage their company's prof_products
*/

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can manage their own prof_products" ON prof_products;

-- Create new policy that checks company association
CREATE POLICY "Users can manage prof_products for their company"
  ON prof_products
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM proforma p
      JOIN usuarios u ON u.companiesid = p.companiesid
      WHERE p.id = prof_products.proformaid
      AND u.id = auth.uid()
    )
  );