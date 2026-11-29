-- Adds the optional issue start date to the schema.
ALTER TABLE issues ADD COLUMN IF NOT EXISTS started_on date;
