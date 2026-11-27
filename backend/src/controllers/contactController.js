const ContactMessage = require("../models/ContactMessage");
const httpError = require("../utils/httpError");

async function submitMessage(req, res) {
  const { fullName, subject, message } = req.body || {};
  if (
    typeof fullName !== "string" ||
    typeof subject !== "string" ||
    typeof message !== "string" ||
    !fullName.trim() ||
    !subject.trim() ||
    !message.trim()
  ) {
    throw httpError(400, "Name, subject, and message are required.");
  }
  if (fullName.trim().length > 100 || subject.trim().length > 150 || message.trim().length > 5000) {
    throw httpError(400, "Contact form content exceeds the allowed length.");
  }

  const savedMessage = await ContactMessage.create({
    senderUsername: req.auth.username,
    fullName: fullName.trim(),
    subject: subject.trim(),
    message: message.trim(),
  });

  return res.status(201).json({
    id: savedMessage._id.toString(),
    fullName: savedMessage.fullName,
    subject: savedMessage.subject,
    message: savedMessage.message,
    createdAt: savedMessage.createdAt,
  });
}

module.exports = { submitMessage };
