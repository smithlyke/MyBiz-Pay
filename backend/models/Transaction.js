const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        //   Which specific business recorded this transaction?
        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true
        },

        //     Which customer is this for?  (Optional for anonymous cash sales, required for credit)
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            default: null
        },

        // which staff/owner recorded this transaction
        recordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        //   Is this a new "sale" or a customer "payment" toward existing debt?
        type: {
            type: String,
            enum: ["sale", "payment"],
            required: true
        },

        //   Short description of items sold or payment note (e.g "yrds of white, 1 bag of rice")
        description: {
            type: String,
            required: true,
            trim: true
        },

        //   Total value of the sale in Naira (for "payment", this is 0)
        totalAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        //    Unpaid credit added to customer's debt (totalAmount - amountPaid)
        amountPaid: {
            type: Number,
            default: 0,
            min: 0
        },

        //   Unpaid credit added to customer's debt (totalAmount - amountpaid)
        creditAmount: {
            type: Number,
            default: 0
        },

        // Fix 2b: Separate paymentMethod field (String with enum)
        paymentMethod: {
            type: String,
            enum: ["cash", "transfer", "pos", "credit"],
            default: "cash"
        }

    },
    { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);