-- Makes issue title and location optional in the schema.
ALTER TABLE issues ALTER COLUMN title DROP NOT NULL;
ALTER TABLE issues ALTER COLUMN location DROP NOT NULL;
