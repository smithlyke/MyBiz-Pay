const express = require("express");
const router = express.Router();
const {
  recordSale,
  recordPayment,
  getBusinessTransactions,
  getMyShopTransactions

} = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

router.post("/business/:businessId/sale", protect, recordSale);
router.post("/business/:businessId/payment", protect, recordPayment);
router.get("/business/:businessId", protect, getBusinessTransactions);
router.get("/my-receipts/:businessId", protect, getMyShopTransactions);


module.exports = router;