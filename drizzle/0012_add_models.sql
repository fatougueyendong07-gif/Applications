CREATE TABLE IF NOT EXISTS "models" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "name" varchar(255) NOT NULL UNIQUE,
  "productNumber" varchar(255),
  "requiredUnits" integer DEFAULT 1,
  "electricalConnections" integer DEFAULT 0,
  "isHalfRack" boolean DEFAULT false,
  "weight" integer DEFAULT 0,
  "depth" integer DEFAULT 1,
  "powerConsumption" integer DEFAULT 0,
  "manufacturerId" integer,
  "comments" text,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);





























