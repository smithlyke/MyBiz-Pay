
const mongoose = require("mongoose");

//rules and fields for every user in our database

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 100
        },
        phone: {
            type: String,       //(optional)
            trim: true
        },

        password: {
            type: String,
            required: true,
            select: false      //security rule(never include the password when we fetch a users profile, unless explicitly requested )
        },

        accountType: {
            type: String,
            enum: ["business", "customer", "both"],
            default: "customer"
        },

        isVerified: {
            type: Boolean,
            default: false 
        }

    },

    {timestamps: true}     //auto add and update time to every user

);

module.exports = mongoose.model("User", userSchema);
