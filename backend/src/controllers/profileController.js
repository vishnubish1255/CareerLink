const { Readable } = require("node:stream");
const mongoose = require("mongoose");
const UserProfile = require("../models/UserProfile");
const httpError = require("../utils/httpError");
const toProfileDto = require("../utils/profileDto");

const MAX_RESUME_SIZE = 10 * 1024 * 1024;

function getResumeBucket() {
  // GridFS stores resume data in MongoDB chunks rather than a large profile document.
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "resumes" });
}

function safeFilename(filename) {
  const basename = filename.replace(/\\/g, "/").split("/").pop() || "resume.pdf";
  return basename.replace(/[\r\n"]/g, "_").slice(0, 180);
}

function saveResume(bucket, file, username) {
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(safeFilename(file.originalname), {
      contentType: "application/pdf",
      metadata: { ownerUsername: username },
    });

    uploadStream.once("error", reject);
    uploadStream.once("finish", () => resolve(uploadStream.id));
    Readable.from(file.buffer).pipe(uploadStream);
  });
}

async function listProfiles(_req, res) {
  const profiles = await UserProfile.find().sort({ createdAt: 1 });
  return res.json(profiles.map(toProfileDto));
}

async function saveProfile(req, res) {
  const { name, profession, details } = req.body || {};
  if (![name, profession, details].every((value) => typeof value === "string" && value.trim())) {
    throw httpError(400, "Name, profession, and details are required.");
  }
  if (name.trim().toLowerCase() !== req.auth.username.toLowerCase()) {
    throw httpError(400, "Your profile name must match your account username.");
  }
  if (profession.trim().length > 100 || details.trim().length > 500) {
    throw httpError(400, "Profession or details exceed the allowed length.");
  }

  // Registration already creates a profile; this endpoint updates it or creates it if missing.
  const profile = await UserProfile.findOneAndUpdate(
    { ownerUsername: req.auth.username },
    {
      $set: {
        name: req.auth.username,
        profession: profession.trim(),
        details: details.trim(),
      },
      $setOnInsert: {
        ownerUsername: req.auth.username,
        connectedUsernames: [],
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return res.json(toProfileDto(profile));
}

async function toggleConnection(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "Profile not found.");
  }

  const profile = await UserProfile.findById(req.params.id);
  if (!profile) {
    throw httpError(404, "Profile not found.");
  }
  if (profile.ownerUsername.toLowerCase() === req.auth.username.toLowerCase()) {
    throw httpError(400, "You cannot follow your own profile.");
  }

  const existingIndex = profile.connectedUsernames.indexOf(req.auth.username);
  if (existingIndex >= 0) {
    profile.connectedUsernames.splice(existingIndex, 1);
  } else {
    profile.connectedUsernames.push(req.auth.username);
  }

  await profile.save();
  return res.json(toProfileDto(profile));
}

async function uploadResume(req, res) {
  if (!req.file) {
    throw httpError(400, "Choose a PDF resume to upload.");
  }
  if (
    req.file.mimetype !== "application/pdf" ||
    !req.file.originalname.toLowerCase().endsWith(".pdf") ||
    req.file.buffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw httpError(400, "Only valid PDF files can be uploaded.");
  }

  const profile = await UserProfile.findOne({ ownerUsername: req.auth.username });
  if (!profile) {
    throw httpError(404, "No profile found for this account.");
  }

  const bucket = getResumeBucket();
  const previousFileId = profile.resumeFileId;
  const newFileId = await saveResume(bucket, req.file, req.auth.username);
  profile.resumeFileId = newFileId;
  profile.resumeFilename = safeFilename(req.file.originalname);

  try {
    await profile.save();
  } catch (error) {
    try {
      await bucket.delete(newFileId);
    } catch (cleanupError) {
      console.error("Could not clean up an unlinked resume upload:", cleanupError);
    }
    throw error;
  }

  if (previousFileId) {
    try {
      await bucket.delete(previousFileId);
    } catch (cleanupError) {
      // The new resume is saved; report cleanup trouble in the server log for recovery.
      console.error("Could not remove the previous resume from GridFS:", cleanupError);
    }
  }

  return res.json(toProfileDto(profile));
}

async function downloadResume(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "Profile not found.");
  }

  const profile = await UserProfile.findById(req.params.id);
  if (!profile) {
    throw httpError(404, "Profile not found.");
  }
  if (!profile.resumeFileId) {
    throw httpError(404, "This user has not uploaded a resume.");
  }
  if (!profile.connectedUsernames.includes(req.auth.username)) {
    throw httpError(403, "You must follow this user to download their resume.");
  }

  const bucket = getResumeBucket();
  const [file] = await bucket.find({ _id: profile.resumeFileId }).toArray();
  if (!file) {
    throw httpError(404, "Resume file was not found.");
  }

  res.type("application/pdf");
  res.attachment(profile.resumeFilename || file.filename || "resume.pdf");
  res.setHeader("Cache-Control", "private, no-store");

  const downloadStream = bucket.openDownloadStream(profile.resumeFileId);
  downloadStream.once("error", next);
  return downloadStream.pipe(res);
}

module.exports = {
  listProfiles,
  saveProfile,
  toggleConnection,
  uploadResume,
  downloadResume,
  MAX_RESUME_SIZE,
};
