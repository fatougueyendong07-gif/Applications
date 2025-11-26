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
  console.error("\n📝 Pour résoudre ce problème:");
  console.error("   1. Créez un fichier .env à la racine du projet (gestion_incidents_app/)");
  console.error("   2. Ajoutez la ligne suivante avec votre URL de connexion PostgreSQL:");
  console.error("      DATABASE_URL=postgresql://user:password@localhost:5432/incidents_db");
  console.error("\n   Exemple:");
  console.error("      DATABASE_URL=postgresql://postgres:monmotdepasse@localhost:5432/incidents_db");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });

async function main() {
  const email = "fatougueyendong07@gmail.com";
  const password = "Passer123";
  const role = "user"; // Changez selon vos besoins: user, dsi, technician, admin

  const hash = bcrypt.hashSync(password, 10);
  
  // Ensure password_hash column exists
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

  // Try to find user by email
  let user = await pool.query(`SELECT id, email, name, "openId", role FROM users WHERE email = $1`, [email]);
  
  if (user.rows.length === 0) {
    // User doesn't exist, create it
    const openId = `local_${Buffer.from(email).toString("hex").slice(0, 24)}`;
    await pool.query(`
      INSERT INTO users (openId, name, email, loginMethod, role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
      VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
    `, [openId, null, email, role, hash]);
    
    console.log(`✅ Utilisateur créé avec succès!`);
  } else {
    // User exists, update password and role
    const foundUser = user.rows[0];
    await pool.query(
      `UPDATE users SET password_hash = $1, role = $2, "updatedAt" = NOW() WHERE id = $3`,
      [hash, role, foundUser.id]
    );
    
    console.log(`✅ Utilisateur mis à jour avec succès!`);
    console.log(`   ID: ${foundUser.id}`);
    console.log(`   Email: ${foundUser.email}`);
    console.log(`   Rôle: ${role}`);
  }

  await pool.end();
  console.log(`\n📋 Informations de connexion:`);
  console.log(`   Email: ${email}`);
  console.log(`   Mot de passe: ${password}`);
  console.log(`   Rôle: ${role}`);
  console.log(`   Redirection après login: ${role === 'user' ? '/my-incidents' : role === 'dsi' || role === 'admin' ? '/dsi-dashboard' : '/dashboard'}`);
}

main().catch(err => { 
  console.error("\n❌ Erreur:", err.message);
  if (err.message.includes("SASL") || err.message.includes("password")) {
    console.error("\n💡 Le problème vient probablement de la configuration DATABASE_URL.");
    console.error("   Vérifiez que votre URL de connexion PostgreSQL est correcte.");
    console.error("   Format: postgresql://username:password@host:port/database");
  }
  process.exit(1); 
});

