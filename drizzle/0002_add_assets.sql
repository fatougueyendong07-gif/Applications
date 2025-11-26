-- Add assetId column to incidents table (nullable, so existing data is not affected)
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "assetId" integer;

-- Create assets table
CREATE TABLE IF NOT EXISTS "assets" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "assets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"assetNumber" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(100) NOT NULL,
	"manufacturer" varchar(255),
	"model" varchar(255),
	"serialNumber" varchar(255),
	"status" varchar(50) DEFAULT 'in_service' NOT NULL,
	"location" varchar(255),
	"assignedToId" integer,
	"purchaseDate" timestamp,
	"warrantyExpiry" timestamp,
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "assets_assetNumber_unique" UNIQUE("assetNumber")
);

-- Add foreign key constraint for assetId in incidents (optional, can be added later if needed)
-- ALTER TABLE "incidents" ADD CONSTRAINT "incidents_assetId_assets_id_fk" FOREIGN KEY ("assetId") REFERENCES "assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;































