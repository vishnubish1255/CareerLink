const mongoose = require("mongoose");

const userProfileSchema = new mongoose.Schema(
  {
    ownerUsername: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    profession: { type: String, required: true, trim: true, maxlength: 100 },
    details: { type: String, required: true, trim: true, maxlength: 500 },
    // This array stores the usernames following this profile, matching the React UI contract.
    connectedUsernames: { type: [String], default: [] },
    resumeFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    resumeFilename: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserProfile", userProfileSchema);
