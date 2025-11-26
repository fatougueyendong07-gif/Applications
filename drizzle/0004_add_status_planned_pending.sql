-- Add 'planned' and 'pending' to status enum
-- Note: PostgreSQL doesn't support adding values to existing enums directly
-- We need to recreate the enum type

-- Step 1: Create a new enum with the additional values
DO $$ 
BEGIN
    -- Check if the new enum type already exists
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_new') THEN
        CREATE TYPE status_new AS ENUM ('open', 'assigned', 'in_progress', 'planned', 'pending', 'resolved', 'validated', 'closed');
    END IF;
END $$;

-- Step 2: Update the incidents table to use the new enum
ALTER TABLE incidents ALTER COLUMN status TYPE status_new USING status::text::status_new;

-- Step 3: Drop the old enum and rename the new one
DROP TYPE IF EXISTS status;
ALTER TYPE status_new RENAME TO status;































