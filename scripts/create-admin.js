import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  // Usage: node scripts/create-admin.js <password> "Prenom Nom" admin@example.com [openId]
  const plain = process.argv[2] || "MonMotDePasse123!";
  const name = process.argv[3] || "Administrator";
  const email = process.argv[4] || "admin@local";
  const openId = process.argv[5] || process.env.OWNER_OPEN_ID || "owner_test_001";
  const hash = bcrypt.hashSync(plain, 10);
  // Ensure password_hash column exists
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

  const query = `
    INSERT INTO users (openId, name, email, loginMethod, role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
    VALUES ($1,$2,$3,'local','admin',true,NOW(),NOW(),NOW(),$4)
    ON CONFLICT (openId) DO UPDATE SET
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      role = EXCLUDED.role,
      password_hash = EXCLUDED.password_hash,
      "updatedAt" = NOW();
  `;

  await pool.query(query, [openId, name, email, hash]);
  await pool.end();
  console.log("Admin created/updated:", openId);
  console.log("Nom :", name);
  console.log("Email :", email);
  console.log("Mot de passe (clair) :", plain);
}

main().catch(err => { console.error(err); process.exit(1); });
