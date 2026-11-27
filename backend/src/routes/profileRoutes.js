const express = require("express");
const multer = require("multer");
const authenticate = require("../middleware/authenticate");
const httpError = require("../utils/httpError");
const {
  listProfiles,
  saveProfile,
  toggleConnection,
  uploadResume,
  downloadResume,
  MAX_RESUME_SIZE,
} = require("../controllers/profileController");

const router = express.Router();
const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_SIZE, files: 1 },
  fileFilter(_req, file, callback) {
    if (file.mimetype !== "application/pdf") {
      return callback(httpError(400, "Only PDF resumes are allowed."));
    }
    return callback(null, true);
  },
});

router.get("/", listProfiles);
router.post("/", authenticate, saveProfile);
router.post("/resume", authenticate, resumeUpload.single("file"), uploadResume);
router.post("/:id/connect", authenticate, toggleConnection);
router.get("/:id/resume", authenticate, downloadResume);

module.exports = router;
