// Script simple pour créer un utilisateur DSI
// Utilise le même mécanisme que setup-user.js mais avec les paramètres DSI

import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("❌ Erreur: DATABASE_URL n'est pas défini.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });

async function main() {
  const email = "dsi@example.com";
  const password = "dsi123";
  const name = "DSI Manager";
  const role = "dsi";

  const hash = bcrypt.hashSync(password, 10);
  
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

  // Try to find user by email
  let user = await pool.query(`SELECT id, email, name, role FROM users WHERE email = $1`, [email]);
  
  if (user.rows.length === 0) {
    // User doesn't exist, create it
    const openId = `local_${Buffer.from(email).toString("hex").slice(0, 24)}`;
    
    // Try with quoted column names first (PostgreSQL standard)
    try {
      await pool.query(`
        INSERT INTO users ("openId", name, email, "loginMethod", role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
        VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
      `, [openId, name, email, role, hash]);
    } catch (err) {
      // If that fails, try without quotes (lowercase columns)
      await pool.query(`
        INSERT INTO users (openid, name, email, loginmethod, role, isactive, createdat, updatedat, lastsignedin, password_hash)
        VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
      `, [openId, name, email, role, hash]);
    }
    
    console.log(`✅ Utilisateur DSI créé avec succès!`);
  } else {
    // User exists, update password and role
    const foundUser = user.rows[0];
    try {
      await pool.query(
        `UPDATE users SET password_hash = $1, role = $2, name = $3, "updatedAt" = NOW() WHERE id = $4`,
        [hash, role, name, foundUser.id]
      );
    } catch (err) {
      await pool.query(
        `UPDATE users SET password_hash = $1, role = $2, name = $3, updatedat = NOW() WHERE id = $4`,
        [hash, role, name, foundUser.id]
      );
    }
    
    console.log(`✅ Utilisateur DSI mis à jour avec succès!`);
    console.log(`   ID: ${foundUser.id}`);
  }

  await pool.end();
  console.log(`\n📋 Informations de connexion DSI:`);
  console.log(`   Email: ${email}`);
  console.log(`   Mot de passe: ${password}`);
  console.log(`   Nom: ${name}`);
  console.log(`   Rôle: ${role}`);
  console.log(`   Redirection après login: /dsi-dashboard`);
  console.log(`\n🔐 Vous pouvez maintenant vous connecter avec ces identifiants!`);
}

main().catch(err => { 
  console.error("\n❌ Erreur:", err.message);
  process.exit(1); 
});

































