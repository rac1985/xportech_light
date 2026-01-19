/*
  # Initial Schema Setup

  1. New Tables
    - `companies`
      - `id` (uuid, primary key)
      - `companyname` (text, unique)
      - `created_at` (timestamp)
    - `usuarios`
      - `id` (uuid, primary key)
      - `name` (text)
      - `email` (text, unique)
      - `senha` (text)
      - `first_access` (boolean)
      - `company_id` (uuid, foreign key)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users
*/

-- Create companies table
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companyname text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create usuarios table
CREATE TABLE IF NOT EXISTS usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  senha text NOT NULL,
  first_access boolean DEFAULT true,
  company_id uuid REFERENCES companies(id),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Create policies for companies
CREATE POLICY "Companies are viewable by all authenticated users"
  ON companies
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Companies can be created by admin users"
  ON companies
  FOR INSERT
  TO authenticated
  USING (true);

-- Create policies for usuarios
CREATE POLICY "Users can view their own data"
  ON usuarios
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own data"
  ON usuarios
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "New users can be created"
  ON usuarios
  FOR INSERT
  TO anon
  WITH CHECK (true);