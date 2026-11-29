const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");

const authRoutes = require("./routes/auth");
const contactRoutes = require("./routes/contacts");
const interactionRoutes = require("./routes/interactions");
const dashboardRoutes = require("./routes/dashboard");
const listRoutes = require("./routes/lists");
const uploadRoutes = require("./routes/uploads");
const { requireAuth } = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
const isTest = process.env.NODE_ENV === "test";

app.set("trust proxy", 1); // Render sits behind a proxy; needed for correct client IPs in rate limiting
app.use(helmet());        // secure HTTP headers

// Only the frontend address(es) in CLIENT_ORIGIN may call the API from a browser (empty = allow all, for local dev)
const origins = (process.env.CLIENT_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

app.use(express.json({ limit: "100kb" }));
if (!isTest) app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev")); // request logger

// Rate limits: generous for normal use, strict for login and register (stops password guessing)
const limiter = (max, windowMs) => rateLimit({ windowMs, limit: max, standardHeaders: true, legacyHeaders: false, skip: () => isTest });
app.use("/api", limiter(600, 15 * 60 * 1000));
app.use("/api/auth", limiter(20, 15 * 60 * 1000));

// Health check: real uptime and a timed ping to MongoDB (shown in the sidebar and used by Render)
app.get("/api/health", async (req, res) => {
  const started = Date.now();
  let db = "down";
  try {
    await mongoose.connection.db.admin().ping();
    db = "connected";
  } catch (err) {
    db = "down";
  }
  res.json({
    status: db === "connected" ? "ok" : "degraded",
    uptimeSeconds: Math.round(process.uptime()),
    db,
    dbLatencyMs: Date.now() - started,
  });
});

app.use("/api/auth", authRoutes);                          // public: register, login (me needs a token)
app.use("/api/contacts", requireAuth, contactRoutes);      // everything below needs a valid token
app.use("/api/interactions", requireAuth, interactionRoutes);
app.use("/api/dashboard", requireAuth, dashboardRoutes);
app.use("/api/lists", requireAuth, listRoutes);
app.use("/api/uploads", requireAuth, uploadRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
