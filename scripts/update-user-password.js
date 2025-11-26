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
  console.error("\n📝 Créez un fichier .env.local avec:");
  console.error("   DATABASE_URL=postgresql://user:password@localhost:5432/incidents_db");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });

async function main() {
  // Usage: node scripts/update-user-password.js <email_or_name> <password> [role]
  const identifier = process.argv[2];
  const password = process.argv[3];
  const role = process.argv[4]; // Optional: user, dsi, technician, admin

  if (!identifier || !password) {
    console.error("Usage: node scripts/update-user-password.js <email_or_name> <password> [role]");
    console.error("Example: node scripts/update-user-password.js fatougueyendong07@gmail.com MonMotDePasse123! user");
    console.error("Roles disponibles: user, dsi, technician, admin");
    process.exit(1);
  }

  const validRoles = ['user', 'dsi', 'technician', 'admin'];
  if (role && !validRoles.includes(role)) {
    console.error(`❌ Rôle invalide: ${role}`);
    console.error(`Roles valides: ${validRoles.join(', ')}`);
    process.exit(1);
  }

  const hash = bcrypt.hashSync(password, 10);
  
  // Ensure password_hash column exists
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

  // Try to find user by email first, then by name
  let user = await pool.query(`SELECT id, email, name, "openId", role FROM users WHERE email = $1`, [identifier]);
  
  if (user.rows.length === 0) {
    user = await pool.query(`SELECT id, email, name, "openId", role FROM users WHERE name = $1`, [identifier]);
  }

  if (user.rows.length === 0) {
    // User doesn't exist, create it
    console.log(`\n👤 Utilisateur non trouvé. Création d'un nouvel utilisateur...`);
    const openId = `local_${Buffer.from(identifier).toString("hex").slice(0, 24)}`;
    const isEmail = identifier.includes("@");
    const userName = isEmail ? null : identifier;
    const userEmail = isEmail ? identifier : null;
    const defaultRole = role || "user";
    
    try {
      await pool.query(`
        INSERT INTO users ("openId", name, email, "loginMethod", role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
        VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
      `, [openId, userName, userEmail, defaultRole, hash]);
      console.log(`✅ Nouvel utilisateur créé avec succès!`);
    } catch (err) {
      // Try with lowercase column names
      await pool.query(`
        INSERT INTO users (openid, name, email, loginmethod, role, isactive, createdat, updatedat, lastsignedin, password_hash)
        VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
      `, [openId, userName, userEmail, defaultRole, hash]);
      console.log(`✅ Nouvel utilisateur créé avec succès!`);
    }
    
    // Fetch the newly created user
    user = await pool.query(`SELECT id, email, name, "openId", role FROM users WHERE email = $1 OR "openId" = $2`, [identifier, openId]);
    if (user.rows.length === 0) {
      user = await pool.query(`SELECT id, email, name, openid, role FROM users WHERE email = $1 OR openid = $2`, [identifier, openId]);
    }
  }

  const foundUser = user.rows[0];
  console.log(`\n👤 Utilisateur trouvé:`);
  console.log(`   ID: ${foundUser.id}`);
  console.log(`   Email: ${foundUser.email || 'N/A'}`);
  console.log(`   Nom: ${foundUser.name || 'N/A'}`);
  console.log(`   Rôle actuel: ${foundUser.role}`);

  // Update password_hash and optionally role
  if (role) {
    console.log(`   Nouveau rôle: ${role}`);
    await pool.query(
      `UPDATE users SET password_hash = $1, role = $2, "updatedAt" = NOW() WHERE id = $3`,
      [hash, role, foundUser.id]
    );
  } else {
    await pool.query(
      `UPDATE users SET password_hash = $1, "updatedAt" = NOW() WHERE id = $2`,
      [hash, foundUser.id]
    );
  }

  await pool.end();
  console.log(`\n✅ Mise à jour réussie!`);
  console.log(`   Utilisateur: ${foundUser.email || foundUser.name || foundUser.openId}`);
  console.log(`   Mot de passe: ${password}`);
  if (role) {
    console.log(`   Rôle: ${role}`);
  }
}

main().catch(err => { 
  console.error(err); 
  process.exit(1); 
});

