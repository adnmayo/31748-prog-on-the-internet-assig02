const express = require("express");
const path = require("path");

const createCitiesRouter = require("./routes/cities");
const createBookingsRouter = require("./routes/bookings");
const createAuthRouter = require("./routes/auth");
const createAdminRouter = require("./routes/admin");
const { authenticateToken, requireAdmin } = require("./middleware/auth");

function createApp(db) {
  const app = express();

  // Serve the frontend from the /public directory
  app.use(express.static(path.join(__dirname, "..", "public")));

  // Parse incoming JSON requests
  app.use(express.json());

  // Public auth routes — no token required
  app.use("/api/auth", createAuthRouter(db));

  // Protected routes — valid JWT required for all requests
  app.use("/api/cities", authenticateToken, createCitiesRouter(db));
  app.use("/api/bookings", authenticateToken, createBookingsRouter(db));

  // Admin-only routes — valid JWT AND is_admin=1 required
  app.use("/api/admin", authenticateToken, requireAdmin, createAdminRouter(db));

  return app;
}

module.exports = createApp;
