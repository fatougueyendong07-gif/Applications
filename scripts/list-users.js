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
  try {
    const result = await pool.query(`
      SELECT 
        id,
        "openId",
        name,
        email,
        role,
        "loginMethod",
        "isActive",
        "createdAt",
        "lastSignedIn",
        CASE WHEN password_hash IS NULL THEN 'Non défini' ELSE 'Défini' END as password_status
      FROM users
      ORDER BY "createdAt" DESC
    `);

    if (result.rows.length === 0) {
      console.log("Aucun utilisateur trouvé dans la base de données.");
    } else {
      console.log(`\n📋 ${result.rows.length} utilisateur(s) trouvé(s) dans la base de données:\n`);
      console.log("─".repeat(100));
      result.rows.forEach((user, index) => {
        console.log(`\n${index + 1}. Utilisateur #${user.id}`);
        console.log(`   OpenId: ${user.openId}`);
        console.log(`   Nom: ${user.name || 'N/A'}`);
        console.log(`   Email: ${user.email || 'N/A'}`);
        console.log(`   Rôle: ${user.role}`);
        console.log(`   Méthode de login: ${user.loginMethod || 'N/A'}`);
        console.log(`   Actif: ${user.isActive ? 'Oui' : 'Non'}`);
        console.log(`   Mot de passe: ${user.password_status}`);
        console.log(`   Créé le: ${new Date(user.createdAt).toLocaleString('fr-FR')}`);
        console.log(`   Dernière connexion: ${new Date(user.lastSignedIn).toLocaleString('fr-FR')}`);
        console.log("─".repeat(100));
      });
    }

    // Statistiques par rôle
    const stats = await pool.query(`
      SELECT role, COUNT(*) as count
      FROM users
      GROUP BY role
      ORDER BY role
    `);

    if (stats.rows.length > 0) {
      console.log("\n📊 Statistiques par rôle:\n");
      stats.rows.forEach(stat => {
        console.log(`   ${stat.role}: ${stat.count} utilisateur(s)`);
      });
    }
  } catch (err) {
    console.error("Erreur lors de la récupération des utilisateurs:", err);
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

