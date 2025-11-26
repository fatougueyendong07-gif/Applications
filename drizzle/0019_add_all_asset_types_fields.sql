-- Add fields for all asset types: Peripheral, Printer, Cartridge, Consumable, Phone, Rack, Enclosure, PDU, Passive Device

-- Peripheral-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "peripheralType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "brand" varchar(255);

-- Printer-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "printerType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "initialPageCounter" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "currentPageCount" integer;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "printerPorts" text;

-- Cartridge-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "cartridgeType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "reference" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "alertThreshold" integer DEFAULT 10;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "stockObjective" integer DEFAULT 0;

-- Consumable-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "consumableType" varchar(255);

-- Phone-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "phoneType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "phonePowerType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "numberOfLines" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "phonePorts" text;

-- Rack-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "rackType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "serverRoom" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "roomPosition" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "numberOfUnits" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "height" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "width" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "depth" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "doorOrientation" varchar(50);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "maxPower" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "measuredPower" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "maxWeight" integer DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "backgroundColor" varchar(7);

-- Enclosure-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "enclosureType" varchar(255);
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "powerSupplies" integer DEFAULT 1;

-- PDU-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "pduType" varchar(255);

-- Passive device-specific fields
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "passiveDeviceType" varchar(255);




