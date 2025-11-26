-- Migration: Add incidentAttachments table
CREATE TABLE IF NOT EXISTS "incidentAttachments" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "incidentId" integer NOT NULL,
  "fileName" varchar(255) NOT NULL,
  "filePath" varchar(500) NOT NULL,
  "fileSize" integer NOT NULL,
  "mimeType" varchar(100),
  "uploadedById" integer NOT NULL,
  "uploadedAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "incident_attachment_incident_id_idx" ON "incidentAttachments" ("incidentId");
CREATE INDEX IF NOT EXISTS "incident_attachment_uploaded_by_idx" ON "incidentAttachments" ("uploadedById");





























