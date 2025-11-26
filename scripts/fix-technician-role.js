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
  if (!process.env.DATABASE_URL) {
    console.error("ERROR: DATABASE_URL environment variable is not set.");
    process.exit(1);
  }

  try {
    console.log("🔧 Correction de l'enum user_role...\n");

    // 1. Vérifier les valeurs actuelles de l'enum
    const enumValues = await pool.query(`
      SELECT enumlabel 
      FROM pg_enum 
      WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
      ORDER BY enumsortorder;
    `);
    
    console.log("📋 Valeurs actuelles de l'enum user_role :");
    enumValues.rows.forEach((row) => {
      console.log(`   - ${row.enumlabel}`);
    });
    console.log();

    // 2. Vérifier les utilisateurs avec 'technicien' (sans cast)
    const usersWithTechnicien = await pool.query(`
      SELECT id, "openId", name, email, role::text as role_text
      FROM users 
      WHERE role::text = 'technicien';
    `);

    if (usersWithTechnicien.rows.length > 0) {
      console.log(`📊 ${usersWithTechnicien.rows.length} utilisateur(s) avec le rôle 'technicien' :`);
      usersWithTechnicien.rows.forEach((user) => {
        console.log(`   - ${user.name || user.email} (ID: ${user.id})`);
      });
      console.log();

      // 3. Vérifier si 'technician' existe dans l'enum
      const hasTechnician = enumValues.rows.some(row => row.enumlabel === 'technician');
      
      if (!hasTechnician) {
        console.log("➕ Ajout de 'technician' à l'enum user_role...");
        await pool.query(`ALTER TYPE "public"."user_role" ADD VALUE 'technician';`);
        console.log("✅ 'technician' ajouté à l'enum\n");
      }

      // 4. Mettre à jour les utilisateurs : utiliser une requête SQL directe
      console.log("🔄 Mise à jour des utilisateurs de 'technicien' vers 'technician'...");
      
      // Utiliser une transaction pour mettre à jour
      await pool.query('BEGIN');
      try {
        // Mettre à jour en utilisant le texte brut
        const updateResult = await pool.query(`
          UPDATE users 
          SET role = 'technician'::user_role 
          WHERE role::text = 'technicien'
          RETURNING id, "openId", name, email;
        `);

        await pool.query('COMMIT');
        
        console.log(`✅ ${updateResult.rows.length} utilisateur(s) mis à jour :`);
        updateResult.rows.forEach((user) => {
          console.log(`   - ${user.name || user.email} (ID: ${user.id})`);
        });
      } catch (updateError) {
        await pool.query('ROLLBACK');
        throw updateError;
      }
    } else {
      console.log("ℹ️  Aucun utilisateur avec le rôle 'technicien' trouvé\n");
    }

    // 5. Vérification finale
    console.log("\n📋 Vérification finale des techniciens :");
    const finalCheck = await pool.query(`
      SELECT id, "openId", name, email, role::text as role_text
      FROM users 
      WHERE role::text IN ('technician', 'technicien')
      ORDER BY id;
    `);

    if (finalCheck.rows.length === 0) {
      console.log("   Aucun technicien trouvé");
    } else {
      finalCheck.rows.forEach((user) => {
        console.log(`   - ${user.name || user.email} (${user.email}) - Rôle: ${user.role_text}`);
      });
    }

    console.log("\n✅ Correction terminée avec succès !");
    console.log("\n💡 Vous pouvez maintenant utiliser :");
    console.log("   SELECT * FROM users WHERE role = 'technician';");
  } catch (error) {
    console.error("❌ Erreur lors de la correction :", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
