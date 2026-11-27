const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema(
  {
    senderUsername: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ContactMessage", contactMessageSchema);
