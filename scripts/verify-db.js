// Script pour vérifier directement dans la base de données PostgreSQL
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
  try {
    // Extraire le nom de la base de données de l'URL
    const dbName = databaseUrl.split('/').pop()?.split('?')[0] || 'unknown';
    
    console.log(`\n📊 Vérification de la base de données: ${dbName}\n`);
    console.log("─".repeat(80));
    
    // Vérifier la structure de la table users
    const tableInfo = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);
    
    console.log("\n📋 Structure de la table 'users':\n");
    tableInfo.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Compter les utilisateurs
    const count = await pool.query(`SELECT COUNT(*) as total FROM users`);
    console.log(`\n👥 Nombre total d'utilisateurs: ${count.rows[0].total}`);
    
    // Lister tous les utilisateurs avec leurs détails
    const users = await pool.query(`
      SELECT 
        id,
        COALESCE("openId", openid) as openid,
        name,
        email,
        role,
        COALESCE("loginMethod", loginmethod) as loginmethod,
        COALESCE("isActive", isactive) as isactive,
        CASE WHEN password_hash IS NULL THEN 'Non défini' ELSE 'Défini' END as password_status
      FROM users
      ORDER BY id;
    `);
    
    console.log("\n📝 Liste des utilisateurs dans la base de données:\n");
    users.rows.forEach((user, index) => {
      console.log(`${index + 1}. ID: ${user.id}`);
      console.log(`   Email: ${user.email || 'N/A'}`);
      console.log(`   Nom: ${user.name || 'N/A'}`);
      console.log(`   Rôle: ${user.role}`);
      console.log(`   OpenId: ${user.openid}`);
      console.log(`   Mot de passe: ${user.password_status}`);
      console.log(`   Actif: ${user.isactive ? 'Oui' : 'Non'}`);
      console.log("─".repeat(80));
    });
    
    // Statistiques par rôle
    const stats = await pool.query(`
      SELECT role, COUNT(*) as count
      FROM users
      GROUP BY role
      ORDER BY role;
    `);
    
    console.log("\n📊 Statistiques par rôle:\n");
    stats.rows.forEach(stat => {
      console.log(`   ${stat.role}: ${stat.count} utilisateur(s)`);
    });
    
    console.log("\n✅ Toutes les données sont stockées dans la base de données PostgreSQL!");
    console.log(`   Base de données: ${dbName}`);
    console.log(`   Table: users\n`);
    
  } catch (err) {
    console.error("\n❌ Erreur:", err.message);
    if (err.message.includes("does not exist")) {
      console.error("\n💡 La table 'users' n'existe pas encore.");
      console.error("   Exécutez les migrations: pnpm db:push");
    }
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

































