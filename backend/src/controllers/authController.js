const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const UserProfile = require("../models/UserProfile");
const httpError = require("../utils/httpError");

function createToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.username,
    expiresIn: "1d",
  });
}

function authResponse(user) {
  return {
    token: createToken(user),
    username: user.username,
    role: user.role,
    details: user.details,
  };
}

async function register(req, res) {
  const { username, email, password, details } = req.body || {};
  const cleanUsername = typeof username === "string" ? username.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanDetails = typeof details === "string" ? details.trim() : "";

  if (!/^[a-zA-Z0-9._-]{3,30}$/.test(cleanUsername)) {
    throw httpError(400, "Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw httpError(400, "A valid email address is required.");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw httpError(400, "Password must be between 8 and 128 characters.");
  }
  if (!cleanDetails || cleanDetails.length > 120) {
    throw httpError(400, "Details/headline are required and must be 120 characters or fewer.");
  }

  const usernameKey = cleanUsername.toLowerCase();
  const existingUser = await User.findOne({
    $or: [{ usernameKey }, { email: cleanEmail }],
  });
  if (existingUser) {
    throw httpError(409, "That username or email is already registered.");
  }

  const user = await User.create({
    username: cleanUsername,
    usernameKey,
    email: cleanEmail,
    passwordHash: await bcrypt.hash(password, 12),
    details: cleanDetails,
  });

  try {
    // New accounts get a basic profile immediately, so the existing UI can find it.
    await UserProfile.create({
      ownerUsername: user.username,
      name: user.username,
      profession: cleanDetails,
      details: "Professional Account",
    });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return res.status(201).json(authResponse(user));
}

async function login(req, res) {
  const { username, email, password } = req.body || {};
  const identifier = typeof username === "string" && username.trim()
    ? username.trim().toLowerCase()
    : typeof email === "string"
      ? email.trim().toLowerCase()
      : "";

  if (!identifier || typeof password !== "string") {
    throw httpError(400, "Username and password are required.");
  }

  const user = await User.findOne({
    $or: [{ usernameKey: identifier }, { email: identifier }],
  }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw httpError(401, "Invalid username or password.");
  }

  return res.json(authResponse(user));
}

module.exports = { register, login };
