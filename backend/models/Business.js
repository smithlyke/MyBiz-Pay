
const mongoose = require("mongoose");

const businessSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        
        businessId: {
            type: String,
            required: true,        // A short, human-friendly ID (like "PB-482910") customers can type to find this shop
            unique: true
        },

        businessType: {
            type: String,
            default: "General"
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true
        },

        phone: String,
        email: String,
        address: String,


        currency: {
            type: String,
            default: "NGN"
        },

        subscriptionPlan: {
            type: String,
            enum: ["free", "premium"],
            default: "free"
        }
    },

    {timestamps: true}
);

module.exports = mongoose.model("Business", businessSchema);