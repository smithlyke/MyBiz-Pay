const express = require("express");
const router = express.Router();
const {
  recordSale,
  recordPayment,
  getBusinessTransactions
} = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

router.post("/business/:businessId/sale", protect, recordSale);
router.post("/business/:businessId/payment", protect, recordPayment);
router.get("/business/:businessId", protect, getBusinessTransactions);

module.exports = router;