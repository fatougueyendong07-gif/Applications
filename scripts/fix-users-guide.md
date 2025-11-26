# Guide pour corriger les utilisateurs existants dans PostgreSQL

Si vous avez créé des utilisateurs manuellement dans PostgreSQL et qu'ils ne peuvent plus se connecter, voici comment les corriger.

## Problème

Les utilisateurs créés manuellement peuvent manquer:
1. Le champ `openId` (requis et unique)
2. Le champ `password_hash` (hash bcrypt du mot de passe)

## Solution

### Option 1: Utiliser le script Node.js (Recommandé)

1. Assurez-vous que `DATABASE_URL` est défini dans votre fichier `.env`:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/incidents_db
   ```

2. Exécutez le script de vérification:
   ```bash
   node scripts/fix-existing-users.js
   ```

3. Pour chaque utilisateur sans mot de passe, utilisez:
   ```bash
   node scripts/update-user-password.js "email@example.com" "MotDePasse" "role"
   ```

### Option 2: Corriger directement dans PostgreSQL

1. Connectez-vous à votre base de données:
   ```bash
   psql -U votre_user -d incidents_db
   ```

2. Vérifiez les utilisateurs:
   ```sql
   SELECT id, name, email, role, 
          CASE WHEN "openId" IS NULL THEN 'MANQUANT' ELSE "openId" END as openId_status,
          CASE WHEN password_hash IS NULL THEN 'MANQUANT' ELSE 'OK' END as password_status
   FROM users;
   ```

3. Pour chaque utilisateur sans `openId`, générez-en un:
   ```sql
   -- Pour un utilisateur avec email
   UPDATE users 
   SET "openId" = 'local_' || substring(md5(email), 1, 24)
   WHERE "openId" IS NULL AND email = 'email@example.com';
   
   -- Pour un utilisateur avec nom seulement
   UPDATE users 
   SET "openId" = 'local_' || substring(md5(name), 1, 24)
   WHERE "openId" IS NULL AND name = 'Nom Utilisateur';
   ```

4. Pour définir un mot de passe, utilisez le script Node.js (plus facile):
   ```bash
   node scripts/update-user-password.js "email@example.com" "VotreMotDePasse" "role"
   ```

   OU générez un hash bcrypt manuellement:
   ```bash
   node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('VotreMotDePasse', 10));"
   ```
   
   Puis mettez à jour dans PostgreSQL:
   ```sql
   UPDATE users 
   SET password_hash = '$2a$10$VOTRE_HASH_GENERE'
   WHERE email = 'email@example.com';
   ```

## Exemple complet

Pour corriger un utilisateur avec email `fatougueyendong@esp.sn`:

1. Vérifier l'utilisateur:
   ```sql
   SELECT * FROM users WHERE email = 'fatougueyendong@esp.sn';
   ```

2. Ajouter openId si manquant:
   ```sql
   UPDATE users 
   SET "openId" = 'local_' || substring(md5('fatougueyendong@esp.sn'), 1, 24)
   WHERE email = 'fatougueyendong@esp.sn' AND "openId" IS NULL;
   ```

3. Définir le mot de passe (utilisez le script Node.js):
   ```bash
   node scripts/update-user-password.js "fatougueyendong@esp.sn" "VotreMotDePasse" "user"
   ```

## Vérification

Après correction, testez la connexion dans l'application. Si ça ne fonctionne toujours pas, vérifiez les logs du serveur pour voir les messages `[LocalAuth]`.


























