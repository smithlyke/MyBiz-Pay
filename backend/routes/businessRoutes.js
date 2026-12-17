const express = require("express");
const router = express.Router();
const { createBusiness, getMyBusinesses } = require("../controllers/businessController");
const { protect } = require("../middleware/authMiddleware");

// Both routes require the user to be logged in ('protect')
router.post("/", protect, createBusiness);
router.get("/my-businesses", protect, getMyBusinesses);

module.exports = router;