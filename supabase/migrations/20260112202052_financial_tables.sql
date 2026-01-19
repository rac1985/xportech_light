/*
  # Add Financial Tables

  1. New Tables
    - `financial`
      - Basic information about financial records
      - Linked to invoice via foreign key
      - Includes payment details and currency conversion
    - `financial_other_costs`
      - Additional costs for financial records
      - Linked to financial via foreign key

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users within their company
*/

-- Create financial table
CREATE TABLE IF NOT EXISTS financial (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date timestamptz DEFAULT now(),
  invoiceid uuid REFERENCES invoice(id),
  companiesid uuid REFERENCES companies(id),
  clientname text NOT NULL,
  suppliername text NOT NULL,
  totalinvoiceusd numeric NOT NULL DEFAULT 0,
  shipmentdate date,
  paymenttype text NOT NULL,
  duedate date,
  currencyrate numeric NOT NULL DEFAULT 0,
  totalpaymentbrl numeric NOT NULL DEFAULT 0,
  downpayment numeric NOT NULL DEFAULT 0,
  balance numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create financial_other_costs table
CREATE TABLE IF NOT EXISTS financial_other_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  financialid uuid REFERENCES financial(id) ON DELETE CASCADE,
  description text NOT NULL,
  value numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE financial ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_other_costs ENABLE ROW LEVEL SECURITY;

-- Create policies for financial
CREATE POLICY "Users can manage financial within their company"
  ON financial
  FOR ALL
  TO authenticated
  USING (
    companiesid IN (
      SELECT companiesid 
      FROM usuarios 
      WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    companiesid IN (
      SELECT companiesid 
      FROM usuarios 
      WHERE id = auth.uid()
    )
  );

-- Create policies for financial_other_costs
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
