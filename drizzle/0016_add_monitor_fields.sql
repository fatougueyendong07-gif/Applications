ALTER TABLE "assets" 
ADD COLUMN IF NOT EXISTS "monitorType" varchar(255),
ADD COLUMN IF NOT EXISTS "size" varchar(50),
ADD COLUMN IF NOT EXISTS "managementType" varchar(255),
ADD COLUMN IF NOT EXISTS "ports" text;





























