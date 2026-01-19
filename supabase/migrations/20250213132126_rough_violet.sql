/*
  # Create Incoterms table and add initial data

  1. New Tables
    - `incoterms`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Incoterm code (e.g., FOB, CIF)
      - `description` (text) - Incoterm description
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `incoterms` table
    - Add policy for authenticated users to read incoterms data
*/

CREATE TABLE IF NOT EXISTS incoterms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  description text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE incoterms ENABLE ROW LEVEL SECURITY;

-- Create policy for reading incoterms
CREATE POLICY "Incoterms are viewable by authenticated users"
  ON incoterms
  FOR SELECT
  TO authenticated
  USING (true);

-- Insert initial incoterms data
INSERT INTO incoterms (code, description) VALUES
  ('FOB', 'Free On Board'),
  ('CIF', 'Cost, Insurance and Freight'),
  ('CFR', 'Cost and Freight'),
  ('EXW', 'Ex Works')
ON CONFLICT (code) DO NOTHING;