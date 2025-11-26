-- Create enum type for change status
DO $$ BEGIN
  CREATE TYPE change_status AS ENUM ('new', 'evaluation', 'approved', 'refused', 'testing', 'deployment', 'closed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create changes table
CREATE TABLE IF NOT EXISTS "changes" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "title" varchar(255) NOT NULL,
  "description" text NOT NULL,
  "status" change_status DEFAULT 'new' NOT NULL,
  "urgency" urgency DEFAULT 'medium' NOT NULL,
  "impact" impact DEFAULT 'medium' NOT NULL,
  "priority" priority DEFAULT 'medium' NOT NULL,
  "category" varchar(100),
  "totalDuration" integer,
  "deploymentPlan" text,
  "backupPlan" text,
  "checklist" text,
  "impacts" text,
  "causes" text,
  "approvalRequest" varchar(100),
  "createdById" integer NOT NULL,
  "assignedToId" integer,
  "requesterId" integer,
  "observerIds" text,
  "resolvedAt" timestamp,
  "closedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "changes_createdById_users_id_fk" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "changes_assignedToId_users_id_fk" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL,
  CONSTRAINT "changes_requesterId_users_id_fk" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE SET NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS "changes_createdById_idx" ON "changes"("createdById");
CREATE INDEX IF NOT EXISTS "changes_assignedToId_idx" ON "changes"("assignedToId");
CREATE INDEX IF NOT EXISTS "changes_status_idx" ON "changes"("status");
CREATE INDEX IF NOT EXISTS "changes_requesterId_idx" ON "changes"("requesterId");































