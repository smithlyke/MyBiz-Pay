const express = require("express");
const router = express.Router();
const {
    addProduct,
    getBusinessProducts,
    restockProduct
} = require("../controllers/productController");
const { protect } = require("../middleware/authMiddleware");

router.post("/business/:businessId", protect, addProduct);
router.get("/business/:businessId", protect, getBusinessProducts);
router.patch("/business/:businessId/:productId/restock", protect, restockProduct);


module.exports = router;