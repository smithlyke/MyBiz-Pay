const Product = require("../models/Product");
const Membership = require("../models/Membership");

// Helper: Verify that the logged-in user belongs to this business
const verifyBusinessAccess = async (userId, businessId) => {
  return await Membership.findOne({ user: userId, business: businessId });
};

// 1. ADD A NEW PRODUCT TO INVENTORY
const addProduct = async (req, res) => {
  try {
    const { businessId } = req.params;
    const { name, category, costPrice, sellingPrice, stockQuantity, lowStockThreshold } = req.body;

    const membership = await verifyBusinessAccess(req.user._id, businessId);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this business" });
    }

    if (!name || sellingPrice === undefined || Number(sellingPrice) < 0) {
      return res.status(400).json({ message: "Product name and a valid selling price are required" });
    }

    const product = await Product.create({
      business: businessId,
      name,
      category: category || "General",
      costPrice: Number(costPrice || 0),
      sellingPrice: Number(sellingPrice),
      stockQuantity: Number(stockQuantity || 0),
      lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5
    });

    res.status(201).json({
      message: `Added "${product.name}" to inventory!`,
      product
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "A product with this name already exists in your inventory"
      });
    }
    res.status(500).json({ message: "Error adding product", error: err.message });
  }
};

// 2. GET ALL PRODUCTS FOR A BUSINESS
const getBusinessProducts = async (req, res) => {
  try {
    const { businessId } = req.params;

    const membership = await verifyBusinessAccess(req.user._id, businessId);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this business" });
    }

    const products = await Product.find({ business: businessId }).sort({ name: 1 });
    res.status(200).json({ products });
  } catch (err) {
    res.status(500).json({ message: "Error fetching products", error: err.message });
  }
};

// 3. RESTOCK AN EXISTING PRODUCT
const restockProduct = async (req, res) => {
  try {
    const { businessId, productId } = req.params;
    const { quantityToAdd } = req.body;

    const membership = await verifyBusinessAccess(req.user._id, businessId);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this business" });
    };

    const qty = Number(quantityToAdd);
    if (!qty || qty <= 0) {
      return res.status(400).json({ message: "Please enter a valid quantity to add" });
    }

    const product = await Product.findOneAndUpdate(
      { _id: productId, business: businessId },
      { $inc: { stockQuantity: qty } },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: `Restocked "${product.name}" (+${qty}). New stock: ${product.stockQuantity}`,
      product
    });
  } catch (err) {
    res.status(500).json({ message: "Error restocking product", error: err.message });
  }
};

module.exports = {
  addProduct,
  getBusinessProducts,
  restockProduct
};
