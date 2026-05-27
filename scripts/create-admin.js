// One-time script to insert an admin user into the database
// Run with: npm run create-admin
// Default credentials username="admin", email="admin@localhost", password="admin1234"

const path = require("path");
const bcrypt = require("bcryptjs");
const { createDbConnection, connectDb } = require(path.join(__dirname, "../src/db/connection"));

const username = process.env.ADMIN_USERNAME || "admin";
const email    = process.env.ADMIN_EMAIL    || "admin@localhost";
const password = process.env.ADMIN_PASSWORD || "admin1234";

async function run() {
  const db = createDbConnection();
  await connectDb(db);

  // Hash the password before storing it
  const hash = await bcrypt.hash(password, 10);

  // Insert the admin user, is_admin=1 grants admin privileges
  db.query(
    "INSERT INTO users (username, email, password_hash, is_admin) VALUES (?, ?, ?, 1)",
    [username, email, hash],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          console.log(`Admin '${username}' already exists.`);
        } else {
          console.error("Error:", err.message);
        }
      } else {
        console.log(`Admin '${username}' created (id=${result.insertId}). Password: ${password}`);
      }
      db.end();
    }
  );
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
