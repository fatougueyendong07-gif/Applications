-- Create enum types for problems
DO $$ BEGIN
  CREATE TYPE problem_status AS ENUM ('new', 'in_progress', 'resolved', 'closed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE urgency AS ENUM ('very_low', 'low', 'medium', 'high', 'very_high');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE impact AS ENUM ('very_low', 'low', 'medium', 'high', 'very_high');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create problems table
CREATE TABLE IF NOT EXISTS "problems" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "title" varchar(255) NOT NULL,
  "description" text NOT NULL,
  "status" problem_status DEFAULT 'new' NOT NULL,
  "urgency" urgency DEFAULT 'medium' NOT NULL,
  "impact" impact DEFAULT 'medium' NOT NULL,
  "priority" priority DEFAULT 'medium' NOT NULL,
  "symptoms" text,
  "causes" text,
  "impacts" text,
  "totalDuration" integer,
  "createdById" integer NOT NULL,
  "assignedToId" integer,
  "resolvedAt" timestamp,
  "closedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "problems_createdById_users_id_fk" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "problems_assignedToId_users_id_fk" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL
);

-- Create problem-incident link table
CREATE TABLE IF NOT EXISTS "problemIncidents" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "problemId" integer NOT NULL,
  "incidentId" integer NOT NULL,
  "linkedAt" timestamp DEFAULT now() NOT NULL,
  "linkedById" integer NOT NULL,
  CONSTRAINT "problemIncidents_problemId_problems_id_fk" FOREIGN KEY ("problemId") REFERENCES "problems"("id") ON DELETE CASCADE,
  CONSTRAINT "problemIncidents_incidentId_incidents_id_fk" FOREIGN KEY ("incidentId") REFERENCES "incidents"("id") ON DELETE CASCADE,
  CONSTRAINT "problemIncidents_linkedById_users_id_fk" FOREIGN KEY ("linkedById") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "problemIncidents_problemId_incidentId_unique" UNIQUE ("problemId", "incidentId")
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS "problems_createdById_idx" ON "problems"("createdById");
CREATE INDEX IF NOT EXISTS "problems_assignedToId_idx" ON "problems"("assignedToId");
CREATE INDEX IF NOT EXISTS "problems_status_idx" ON "problems"("status");
CREATE INDEX IF NOT EXISTS "problemIncidents_problemId_idx" ON "problemIncidents"("problemId");
CREATE INDEX IF NOT EXISTS "problemIncidents_incidentId_idx" ON "problemIncidents"("incidentId");































