/*
  # Add Packing List Tables

  1. New Tables
    - `packinglist`
      - Basic information about the packing list
      - Includes shipping details and totals
    - `packing_products`
      - Products included in the packing list
      - Linked to packinglist via foreign key

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users
*/

-- Create packinglist table
CREATE TABLE IF NOT EXISTS packinglist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date timestamptz DEFAULT now(),
  logo text,
  invnumber text NOT NULL,
  seller text NOT NULL,
  selleraddress text NOT NULL,
  buyer text NOT NULL,
  buyeraddress text NOT NULL,
  consignee text NOT NULL,
  consigneeaddress text NOT NULL,
  notify text NOT NULL,
  notifyaddress text NOT NULL,
  pol text NOT NULL,
  pod text NOT NULL,
  countryoforigin text NOT NULL,
  meansoftransportation text NOT NULL,
  containernr text NOT NULL,
  packingpieces numeric DEFAULT 0,
  packingboxes numeric DEFAULT 0,
  packingnetweight numeric DEFAULT 0,
  packinggrossweight numeric DEFAULT 0,
  packingvolume numeric DEFAULT 0,
  note text,
  companiesid uuid REFERENCES companies(id),
  created_at timestamptz DEFAULT now()
);

-- Create packing_products table
CREATE TABLE IF NOT EXISTS packing_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  packinglistid uuid REFERENCES packinglist(id) ON DELETE CASCADE,
  productsku text NOT NULL,
  productdescription text NOT NULL,
  productquantity numeric NOT NULL DEFAULT 0,
  boxesquantity numeric NOT NULL DEFAULT 0,
  ncm text NOT NULL,
  productnetweight numeric NOT NULL DEFAULT 0,
  productgrossweight numeric NOT NULL DEFAULT 0,
  productvolume numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE packinglist ENABLE ROW LEVEL SECURITY;
ALTER TABLE packing_products ENABLE ROW LEVEL SECURITY;

-- Create policies for packinglist
CREATE POLICY "Users can manage packinglist within their company"
  ON packinglist
  FOR ALL
  TO authenticated
  USING (
    companiesid IN (
      SELECT companiesid 
      FROM usuarios 
      WHERE id = auth.uid()
    )
  );

-- Create policies for packing_products
CREATE POLICY "Users can manage packing_products for their company"
  ON packing_products
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM packinglist p
      JOIN usuarios u ON u.companiesid = p.companiesid
      WHERE p.id = packing_products.packinglistid
      AND u.id = auth.uid()
    )
  );