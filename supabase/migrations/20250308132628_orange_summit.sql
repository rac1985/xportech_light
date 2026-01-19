/*
  # Set up public policies for tables

  1. Security Changes
    - Enable RLS on tables
    - Add public policies for:
      - usuarios table (select, insert, update, delete)
      - companies table (select, insert, update, delete)

  2. Notes
    - All operations are allowed without authentication
    - This removes security restrictions for development purposes
*/

-- Companies table policies
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public select on companies" ON companies;
DROP POLICY IF EXISTS "Allow public insert on companies" ON companies;
DROP POLICY IF EXISTS "Allow public update on companies" ON companies;
DROP POLICY IF EXISTS "Allow public delete on companies" ON companies;

CREATE POLICY "Allow public select on companies"
ON companies FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public insert on companies"
ON companies FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Allow public update on companies"
ON companies FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow public delete on companies"
ON companies FOR DELETE
TO public
USING (true);

-- Usuarios table policies
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public select on usuarios" ON usuarios;
DROP POLICY IF EXISTS "Allow public insert on usuarios" ON usuarios;
DROP POLICY IF EXISTS "Allow public update on usuarios" ON usuarios;
DROP POLICY IF EXISTS "Allow public delete on usuarios" ON usuarios;

CREATE POLICY "Allow public select on usuarios"
ON usuarios FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public insert on usuarios"
ON usuarios FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Allow public update on usuarios"
ON usuarios FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow public delete on usuarios"
ON usuarios FOR DELETE
TO public
USING (true);