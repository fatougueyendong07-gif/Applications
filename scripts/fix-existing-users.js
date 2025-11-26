import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env files
dotenv.config({ path: path.join(__dirname, "..", ".env.local") });
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("❌ Erreur: DATABASE_URL n'est pas défini dans les variables d'environnement.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });

async function main() {
  console.log("🔍 Vérification et correction des utilisateurs existants...\n");

  try {
    // Ensure password_hash column exists
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

    // Get all users
    let users;
    try {
      // Try with camelCase column names first
      users = await pool.query(`
        SELECT id, "openId", name, email, role, password_hash, "isActive"
        FROM users
      `);
    } catch (e) {
      // Try with lowercase column names
      users = await pool.query(`
        SELECT id, openid, name, email, role, password_hash, isactive
        FROM users
      `);
    }

    console.log(`📊 ${users.rows.length} utilisateur(s) trouvé(s) dans la base de données\n`);

    for (const user of users.rows) {
      const userId = user.id;
      const userName = user.name || user.email || `User ${userId}`;
      const userEmail = user.email;
      const userRole = user.role;
      const hasOpenId = user.openId || user.openid;
      const hasPassword = user.password_hash;
      const isActive = user.isactive !== undefined ? user.isactive : user.isActive;

      console.log(`👤 Utilisateur: ${userName} (${userEmail || 'pas d\'email'})`);
      console.log(`   - ID: ${userId}`);
      console.log(`   - Rôle: ${userRole}`);
      console.log(`   - openId: ${hasOpenId ? '✅' : '❌ MANQUANT'}`);
      console.log(`   - password_hash: ${hasPassword ? '✅' : '❌ MANQUANT'}`);
      console.log(`   - isActive: ${isActive}`);

      let needsUpdate = false;
      let openId = hasOpenId;
      let passwordHash = hasPassword;

      // Generate openId if missing
      if (!openId) {
        openId = `local_${Buffer.from(userEmail || userName || String(userId)).toString("hex").slice(0, 24)}`;
        console.log(`   🔧 Génération de openId: ${openId}`);
        needsUpdate = true;
      }

      // If password is missing, ask user to set one
      if (!passwordHash) {
        console.log(`   ⚠️  ATTENTION: Cet utilisateur n'a pas de mot de passe!`);
        console.log(`   💡 Vous devez définir un mot de passe pour cet utilisateur.`);
        console.log(`   💡 Utilisez: node scripts/update-user-password.js "${userEmail || userName}" "VotreMotDePasse" "${userRole}"\n`);
        continue;
      }

      // Update user if needed
      if (needsUpdate) {
        try {
          // Try with camelCase column names
          await pool.query(`
            UPDATE users 
            SET "openId" = $1, "updatedAt" = NOW()
            WHERE id = $2
          `, [openId, userId]);
          console.log(`   ✅ openId mis à jour\n`);
        } catch (e) {
          // Try with lowercase column names
          try {
            await pool.query(`
              UPDATE users 
              SET openid = $1, updatedat = NOW()
              WHERE id = $2
            `, [openId, userId]);
            console.log(`   ✅ openId mis à jour\n`);
          } catch (e2) {
            console.error(`   ❌ Erreur lors de la mise à jour:`, e2.message);
            console.log();
          }
        }
      } else {
        console.log(`   ✅ Aucune correction nécessaire\n`);
      }
    }

    console.log("✅ Vérification terminée!");
    console.log("\n💡 Si des utilisateurs n'ont pas de mot de passe, utilisez:");
    console.log("   node scripts/update-user-password.js \"email@example.com\" \"MotDePasse\" \"role\"");

  } catch (error) {
    console.error("❌ Erreur:", error);
  } finally {
    await pool.end();
  }
}

main().catch(console.error);

