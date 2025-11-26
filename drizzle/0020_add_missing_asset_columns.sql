-- Add all missing columns to assets table
-- This migration adds all columns that should exist but are missing

-- Monitor-specific fields (from 0016)
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "monitorType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "size" varchar(50);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "managementType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "ports" text;

-- Software-specific fields (from 0017)
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "publisherId" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "softwareCategoryId" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "linkableToTicket" boolean DEFAULT true;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "upgradeFromId" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "photos" text;

-- Network device-specific fields (from 0018)
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "networkEquipmentType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "inventoryNumber" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "alternativeUsernameNumber" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "alternativeUsername" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "systemDescription" text;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "snmpIdentifiers" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "networkId" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "uuid" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "memory" integer;

-- Add foreign key constraints if tables exist
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'publishers') THEN
    ALTER TABLE "assets" ADD CONSTRAINT "assets_publisherId_publishers_id_fk" 
    FOREIGN KEY ("publisherId") REFERENCES "publishers"("id") ON DELETE no action ON UPDATE no action;
  END IF;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'softwareCategories') THEN
    ALTER TABLE "assets" ADD CONSTRAINT "assets_softwareCategoryId_softwareCategories_id_fk" 
    FOREIGN KEY ("softwareCategoryId") REFERENCES "softwareCategories"("id") ON DELETE no action ON UPDATE no action;
  END IF;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "assets" ADD CONSTRAINT "assets_upgradeFromId_assets_id_fk" 
  FOREIGN KEY ("upgradeFromId") REFERENCES "assets"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'networks') THEN
    ALTER TABLE "assets" ADD CONSTRAINT "assets_networkId_networks_id_fk" 
    FOREIGN KEY ("networkId") REFERENCES "networks"("id") ON DELETE no action ON UPDATE no action;
  END IF;
EXCEPTION WHEN duplicate_object THEN null;
END $$;




























