const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        // Which specific business owns this product?
        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },
        
        category: {
            type: String,
            required: "General",
            trim: true
        },

        costPrice: {
            type: Number,
            default: 0,
            min: 0
        },

        sellingPrice:{
            type: Number,
            required: true,
            min: 0
        },

        stockQuantity: {
            type: Number,
            default: 0,
            min: 0
        },

        lowStockThreshold: {
            type: Number,
            default: 5,
            min: 0
        }
    },
    { timestamps: true }
)

//prevent duplicate product names inside the same business
productSchema.index({ business: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Product", productSchema);