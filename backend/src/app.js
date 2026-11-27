const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const contactRoutes = require("./routes/contactRoutes");

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const error = new Error("This origin is not allowed by the API CORS policy.");
      error.statusCode = 403;
      return callback(error);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json({ limit: "50kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", authRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/contacts", contactRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Resume must be 10 MB or smaller." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ error: "The submitted data is invalid." });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: "A record with that username or email already exists." });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ error: "Invalid resource identifier." });
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  if (statusCode >= 500) {
    console.error("API request failed:", error);
  }
  return res.status(statusCode).json({
    error: statusCode >= 500 ? "Internal server error." : error.message,
  });
});

module.exports = app;
