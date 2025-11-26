import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Configuration des utilisateurs par défaut
const defaultUsers = [
  {
    name: "Utilisateur Test",
    email: "user@example.com",
    password: "user123",
    role: "user",
    description: "Crée des incidents (matériel ou applicatif)"
  },
  {
    name: "DSI Manager",
    email: "dsi@example.com",
    password: "dsi123",
    role: "dsi",
    description: "Voit l'incident, l'assigne à un technicien, consulte les KPI"
  },
  {
    name: "Technicien Support",
    email: "technician@example.com",
    password: "tech123",
    role: "technician",
    description: "Voit l'incident assigné, le traite, le résout"
  }
];

async function createOrUpdateUser(userConfig) {
  const hash = bcrypt.hashSync(userConfig.password, 10);
  const openId = `local_${Buffer.from(userConfig.email).toString("hex").slice(0, 24)}`;

  // Ensure password_hash column exists
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;`);

  const query = `
    INSERT INTO users (openId, name, email, loginMethod, role, "isActive", "createdAt", "updatedAt", "lastSignedIn", password_hash)
    VALUES ($1, $2, $3, 'local', $4, true, NOW(), NOW(), NOW(), $5)
    ON CONFLICT (openId) DO UPDATE SET
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      role = EXCLUDED.role,
      password_hash = EXCLUDED.password_hash,
      "updatedAt" = NOW(),
      "isActive" = true;
  `;

  await pool.query(query, [openId, userConfig.name, userConfig.email, userConfig.role, hash]);
  
  return { openId, ...userConfig };
}

async function main() {
  console.log("🚀 Configuration des utilisateurs pour la gestion d'incidents...\n");

  try {
    const createdUsers = [];

    for (const userConfig of defaultUsers) {
      const user = await createOrUpdateUser(userConfig);
      createdUsers.push(user);
      console.log(`✅ ${userConfig.role.toUpperCase()}: ${userConfig.name}`);
      console.log(`   Email: ${userConfig.email}`);
      console.log(`   Mot de passe: ${userConfig.password}`);
      console.log(`   Description: ${userConfig.description}`);
      console.log("");
    }

    console.log("─".repeat(80));
    console.log("\n📋 Résumé des utilisateurs créés/mis à jour:\n");
    
    createdUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} (${user.role})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Mot de passe: ${user.password}`);
      console.log("");
    });

    console.log("─".repeat(80));
    console.log("\n📝 Workflow des rôles:\n");
    console.log("1. UTILISATEUR (user):");
    console.log("   → Crée un incident (matériel ou applicatif)");
    console.log("   → Voit ses incidents");
    console.log("   → Valide la résolution après traitement\n");

    console.log("2. DSI (dsi):");
    console.log("   → Voit tous les incidents");
    console.log("   → Assigne l'incident à un technicien");
    console.log("   → Consulte les KPI avec le temps de résolution calculé\n");

    console.log("3. TECHNICIEN (technician):");
    console.log("   → Voit les incidents qui lui sont assignés");
    console.log("   → Traite l'incident");
    console.log("   → Résout l'incident\n");

    console.log("─".repeat(80));
    console.log("\n✅ Configuration terminée!\n");

  } catch (err) {
    console.error("❌ Erreur lors de la configuration:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();

































