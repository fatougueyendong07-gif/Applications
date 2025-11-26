-- Add Agences column to incidents table
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "locationAgency" varchar(255);


