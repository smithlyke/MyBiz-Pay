const express = require("express");
const router = express.Router();
const {
  addCustomer,
  getBusinessCustomers,
  connectToBusiness,
  getMyConnectedShops
} = require("../controllers/customerController");
const { protect } = require("../middleware/authMiddleware");

// Customer-side routes (linking to a business using its PB-XXXXXX code)
router.post("/connect", protect, connectToBusiness);
router.get("/my-shops", protect, getMyConnectedShops);

// Business-side routes (managing customers inside a specific business)
router.post("/business/:businessId", protect, addCustomer);
router.get("/business/:businessId", protect, getBusinessCustomers);

module.exports = router;
