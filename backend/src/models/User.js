const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, maxlength: 30 },
    // A normalized key makes usernames unique regardless of letter casing.
    usernameKey: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    details: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, default: "ROLE_USER", immutable: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
