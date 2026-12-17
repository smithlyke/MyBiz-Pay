
const mongoose = require("mongoose");
const membershipSchema = new mongoose.Schema(
    {
        //which person is this membership for?
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        //which business do they belong to ?

        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true
        },
        
        //Their job title inside this specific business

        role: {
            type: String,
            enum: ["owner", "admin", "manager", "staff"],
            default: "staff"
        },

        //Granular on/off switches for what this staff member is allowed to touch 

        permissions: {
            manageSales:{ type: Boolean, default: false },
            manageCustomers: { type: Boolean, default: false },
            manageInventory:{ type: Boolean, default: false },
            managePayments: { type: Boolean, default: false },
            viewReports: { type: Boolean, default: false }
        }

    },
    { timestamps: true }
);

// Compound index: Ensures the same user cannot be added twice to the exact same business
membershipSchema.index(
    { user: 1, business: 1 },
    { unique: true }
);

module.exports = mongoose.model("Membership", membershipSchema);
