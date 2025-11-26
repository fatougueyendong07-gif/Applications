-- Add software-specific fields to assets table
ALTER TABLE "assets" 
ADD COLUMN IF NOT EXISTS "publisherId" integer,
ADD COLUMN IF NOT EXISTS "softwareCategoryId" integer,
ADD COLUMN IF NOT EXISTS "linkableToTicket" boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS "upgradeFromId" integer,
ADD COLUMN IF NOT EXISTS "photos" text;

-- Create publishers table
CREATE TABLE IF NOT EXISTS "publishers" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "name" varchar(255) NOT NULL UNIQUE,
  "comments" text,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- Create softwareCategories table
CREATE TABLE IF NOT EXISTS "softwareCategories" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "name" varchar(255) NOT NULL UNIQUE,
  "comments" text,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- Add foreign key constraints
DO $$ BEGIN
 ALTER TABLE "assets" ADD CONSTRAINT "assets_publisherId_publishers_id_fk" FOREIGN KEY ("publisherId") REFERENCES "publishers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "assets" ADD CONSTRAINT "assets_softwareCategoryId_softwareCategories_id_fk" FOREIGN KEY ("softwareCategoryId") REFERENCES "softwareCategories"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "assets" ADD CONSTRAINT "assets_upgradeFromId_assets_id_fk" FOREIGN KEY ("upgradeFromId") REFERENCES "assets"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;





























