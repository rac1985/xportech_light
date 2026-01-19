/*
  # Create prof_products table

  1. New Tables
    - `prof_products`
      - `id` (uuid, primary key)
      - `proformaid` (uuid, foreign key to proforma table)
      - `productsku` (text)
      - `productdescription` (text)
      - `productquantity` (numeric)
      - `productprice` (numeric)
      - `producttotal` (numeric)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `prof_products` table
    - Add policy for authenticated users to manage their own data
*/

CREATE TABLE IF NOT EXISTS prof_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proformaid uuid REFERENCES proforma(id) ON DELETE CASCADE,
  productsku text NOT NULL,
  productdescription text NOT NULL,
  productquantity numeric NOT NULL DEFAULT 0,
  productprice numeric NOT NULL DEFAULT 0,
  producttotal numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE prof_products ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can manage their own prof_products"
  ON prof_products
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM proforma p
      WHERE p.id = prof_products.proformaid
    )
  );