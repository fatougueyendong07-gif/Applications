import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local first, then .env
dotenv.config({ path: join(__dirname, "..", ".env.local") });
dotenv.config({ path: join(__dirname, "..", ".env") });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  // Usage: node scripts/create-technician.js <email> <password> "Prenom Nom" [openId]
  const email = process.argv[2];
  const plain = process.argv[3];
  const name = process.argv[4] || "Technicien";
  const openId = process.argv[5] || `tech_${email.replace(/[@.]/g, "_")}`;

  if (!email || !plain) {
    console.error("Usage: node scripts/create-technician.js <email> <password> \"Prenom Nom\" [openId]");
    console.error("Example: node scripts/create-technician.js tech2@example.com MonMotDePasse123! \"Jean Dupont\"");
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    console.error("ERROR: DATABASE_URL environment variable is not set.");
    console.error("Please set it in .env.local file:");
    console.error("DATABASE_URL=postgresql://user:password@localhost:5432/database_name");
    process.exit(1);
  }

  try {
    const hash = bcrypt.hashSync(plain, 10);
    
    // Ensure password_hash column exists
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

    const query = `
      INSERT INTO users ("openId", name, email, "loginMethod", role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
      VALUES ($1, $2, $3, 'local', 'technician', true, NOW(), NOW(), NOW(), $4)
      ON CONFLICT ("openId") DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        role = EXCLUDED.role,
        password_hash = EXCLUDED.password_hash,
        "updatedAt" = NOW();
    `;

    await pool.query(query, [openId, name, email, hash]);
    console.log("✅ Technicien créé/mis à jour avec succès !");
    console.log("OpenId :", openId);
    console.log("Nom :", name);
    console.log("Email :", email);
    console.log("Rôle : technician");
    console.log("Mot de passe (clair) :", plain);
  } catch (error) {
    console.error("❌ Erreur lors de la création du technicien :", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main().catch(err => { 
  console.error(err); 
  process.exit(1); 
});

