-- Script pour corriger l'enum user_role et ajouter 'technician' si nécessaire
-- et mettre à jour les utilisateurs existants

-- 1. Ajouter 'technician' à l'enum si elle n'existe pas déjà
DO $$ 
BEGIN
    -- Vérifier si 'technician' existe dans l'enum
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_enum 
        WHERE enumlabel = 'technician' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        -- Ajouter 'technician' à l'enum
        ALTER TYPE "public"."user_role" ADD VALUE 'technician';
    END IF;
END $$;

-- 2. Mettre à jour les utilisateurs qui ont 'technicien' vers 'technician'
UPDATE users 
SET role = 'technician'::user_role 
WHERE role = 'technicien'::user_role;

-- 3. Vérifier le résultat
SELECT id, "openId", name, email, role FROM users WHERE role IN ('technician', 'technicien');

































