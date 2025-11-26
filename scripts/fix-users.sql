-- Script SQL pour corriger les utilisateurs existants dans PostgreSQL
-- Exécutez ce script dans votre base de données incidents_db

-- 1. S'assurer que la colonne password_hash existe
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;

-- 2. Pour chaque utilisateur sans openId, générer un openId basé sur l'email ou le nom
-- Remplacez 'email@example.com' par l'email réel de votre utilisateur
-- Remplacez 'nom_utilisateur' par le nom réel de votre utilisateur

-- Exemple pour un utilisateur avec email:
-- UPDATE users 
-- SET "openId" = 'local_' || substring(md5(email), 1, 24)
-- WHERE "openId" IS NULL AND email IS NOT NULL;

-- Exemple pour un utilisateur avec nom seulement:
-- UPDATE users 
-- SET "openId" = 'local_' || substring(md5(name), 1, 24)
-- WHERE "openId" IS NULL AND name IS NOT NULL;

-- 3. Vérifier les utilisateurs qui ont besoin d'un openId
SELECT id, name, email, role, 
       CASE WHEN "openId" IS NULL THEN 'MANQUANT' ELSE "openId" END as openId_status,
       CASE WHEN password_hash IS NULL THEN 'MANQUANT' ELSE 'OK' END as password_status
FROM users;

-- 4. Pour définir un mot de passe pour un utilisateur spécifique, utilisez le script Node.js:
-- node scripts/update-user-password.js "email@example.com" "VotreMotDePasse" "role"

-- OU exécutez cette requête SQL (remplacez les valeurs):
-- UPDATE users 
-- SET password_hash = '$2a$10$VOTRE_HASH_BCRYPT_ICI'
-- WHERE email = 'email@example.com';
-- 
-- Pour générer un hash bcrypt, utilisez Node.js:
-- node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('VotreMotDePasse', 10));"


























