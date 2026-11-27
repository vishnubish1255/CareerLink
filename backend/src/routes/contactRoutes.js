const express = require("express");
const authenticate = require("../middleware/authenticate");
const { submitMessage } = require("../controllers/contactController");

const router = express.Router();

router.post("/", authenticate, submitMessage);

module.exports = router;
