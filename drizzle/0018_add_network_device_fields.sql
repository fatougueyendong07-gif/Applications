-- Add network device-specific fields to assets table
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "networkEquipmentType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "inventoryNumber" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "alternativeUsernameNumber" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "alternativeUsername" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "systemDescription" text;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "snmpIdentifiers" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "networkId" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "uuid" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "memory" integer;

-- Add foreign key constraint for networkId
DO $$ BEGIN
 ALTER TABLE "assets" ADD CONSTRAINT "assets_networkId_networks_id_fk" FOREIGN KEY ("networkId") REFERENCES "networks"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;





























