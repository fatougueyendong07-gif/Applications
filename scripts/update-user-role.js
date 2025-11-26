/**
 * Script to update a user's role in the database
 * Usage: node scripts/update-user-role.js <identifier> <role>
 * Example: node scripts/update-user-role.js user@example.com user
 */

import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local" });
config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updateUserRole(identifier, newRole) {
  if (!identifier || !newRole) {
    console.error("Usage: node scripts/update-user-role.js <identifier> <role>");
    console.error("Roles: user, technician, dsi, admin");
    process.exit(1);
  }

  const validRoles = ["user", "technician", "dsi", "admin"];
  if (!validRoles.includes(newRole)) {
    console.error(`Invalid role: ${newRole}`);
    console.error(`Valid roles: ${validRoles.join(", ")}`);
    process.exit(1);
  }

  try {
    // Try to find user by email first
    let result = await pool.query(
      'SELECT id, email, name, role FROM users WHERE email = $1',
      [identifier]
    );

    // If not found by email, try by name
    if (result.rows.length === 0) {
      result = await pool.query(
        'SELECT id, email, name, role FROM users WHERE name = $1',
        [identifier]
      );
    }

    if (result.rows.length === 0) {
      console.error(`User not found: ${identifier}`);
      process.exit(1);
    }

    const user = result.rows[0];
    console.log(`Found user: ${user.email || user.name} (ID: ${user.id})`);
    console.log(`Current role: ${user.role}`);
    console.log(`New role: ${newRole}`);

    // Update the role
    await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2',
      [newRole, user.id]
    );

    console.log(`✅ Successfully updated role to: ${newRole}`);
  } catch (error) {
    console.error("Error updating user role:", error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

const identifier = process.argv[2];
const newRole = process.argv[3];

updateUserRole(identifier, newRole);




























