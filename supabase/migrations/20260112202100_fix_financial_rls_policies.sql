/*
  # Fix Financial RLS Policies

  1. Changes
    - Add WITH CHECK clause to financial table policy
    - Add WITH CHECK clause to financial_other_costs table policy
    - This fixes the INSERT operation permissions
    - Use EXISTS instead of IN for better performance and to handle NULL values
*/

-- Drop and recreate policy for financial
DROP POLICY IF EXISTS "Users can manage financial within their company" ON financial;

CREATE POLICY "Users can manage financial within their company"
  ON financial
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM usuarios 
      WHERE id = auth.uid()
      AND companiesid = financial.companiesid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM usuarios 
      WHERE id = auth.uid()
      AND companiesid = financial.companiesid
    )
  );

-- Drop and recreate policy for financial_other_costs
DROP POLICY IF EXISTS "Users can manage financial_other_costs for their company" ON financial_other_costs;

CREATE POLICY "Users can manage financial_other_costs for their company"
  ON financial_other_costs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM financial f
      JOIN usuarios u ON u.companiesid = f.companiesid
      WHERE f.id = financial_other_costs.financialid
      AND u.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM financial f
      JOIN usuarios u ON u.companiesid = f.companiesid
      WHERE f.id = financial_other_costs.financialid
      AND u.id = auth.uid()
    )
  );
