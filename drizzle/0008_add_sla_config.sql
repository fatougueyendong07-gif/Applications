-- Migration: Add slaConfig table
CREATE TABLE IF NOT EXISTS "slaConfig" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "priority" "priority" NOT NULL UNIQUE,
  "targetResolutionHours" integer NOT NULL,
  "warningThreshold" integer DEFAULT 80 NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- Insert default SLA configurations
INSERT INTO "slaConfig" ("priority", "targetResolutionHours", "warningThreshold")
VALUES 
  ('critical', 2, 80),
  ('high', 4, 80),
  ('medium', 24, 80),
  ('low', 72, 80)
ON CONFLICT ("priority") DO NOTHING;





























