ALTER TABLE "models" 
ADD COLUMN IF NOT EXISTS "frontPhoto" varchar(500),
ADD COLUMN IF NOT EXISTS "rearPhoto" varchar(500),
ADD COLUMN IF NOT EXISTS "otherPhotos" text;





























