-- Fix: Add missing enclosureType column to assets table
ALTER TABLE "assets" ADD COLUMN IF NOT EXISTS "enclosureType" varchar(255);


























