const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // Which specific business owns this customer record?
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },

    // Optional: If the customer also created a MyBiz-Pay account and linked via PB-XXXXXX
    linkedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      trim: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
    },

    address: {
      type: String,
      trim: true
    },

    // Financial tracking (NGN)
    totalPurchases: {
      type: Number,
      default: 0
    },

    totalPaid: {
      type: Number,
      default: 0
    },

    // How much this customer currently owes this business (totalPurchases - totalPaid)
    balanceOwed: {
      type: Number,
      default: 0
    },

    notes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

// Prevent adding duplicate customer phone numbers inside the SAME business
customerSchema.index(
  { business: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: "string", $gt: "" } } }
);

module.exports = mongoose.model("Customer", customerSchema);
