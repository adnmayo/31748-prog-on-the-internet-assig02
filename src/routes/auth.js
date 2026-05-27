const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../middleware/auth");

function createAuthRouter(db) {
  const router = express.Router();

  router.post("/register", async (req, res) => {
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Username, email, and password are required." });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
        [username.trim(), email.trim(), passwordHash],
        (err, result) => {
          if (err) {
            if (err.code === "ER_DUP_ENTRY") {
              return res.status(409).json({ error: "Username or email already exists." });
            }
            console.error("Query error:", err.message);
            return res.status(500).json({ error: "Database error." });
          }

          const token = jwt.sign(
            { userId: result.insertId, username: username.trim() },
            JWT_SECRET,
            { expiresIn: "24h" }
          );

          return res.status(201).json({ token, username: username.trim() });
        }
      );
    } catch (err) {
      console.error("Register error:", err.message);
      return res.status(500).json({ error: "Server error." });
    }
  });

  router.post("/login", (req, res) => {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required." });
    }

    db.query(
      "SELECT user_id, username, password_hash, is_admin FROM users WHERE username = ?",
      [username.trim()],
      async (err, results) => {
        if (err) {
          console.error("Query error:", err.message);
          return res.status(500).json({ error: "Database error." });
        }

        if (results.length === 0) {
          return res.status(401).json({ error: "Invalid username or password." });
        }

        const user = results[0];

        try {
          const match = await bcrypt.compare(password, user.password_hash);
          if (!match) {
            return res.status(401).json({ error: "Invalid username or password." });
          }

          const isAdmin = user.is_admin === 1;

          const token = jwt.sign(
            { userId: user.user_id, username: user.username, isAdmin },
            JWT_SECRET,
            { expiresIn: "24h" }
          );

          return res.json({ token, username: user.username, isAdmin });
        } catch (err) {
          console.error("Login error:", err.message);
          return res.status(500).json({ error: "Server error." });
        }
      }
    );
  });

  return router;
}

module.exports = createAuthRouter;
