
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Settings for secure browser cookie (our "VIP wristband")

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"

};

// Helper function to create a signed JWT token using the user's unique database ID
const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    });
};

// REGISTER A NEW USER
const register = async (req, res) =>{
    try{
        //geting details the user typed into frontend form
        const {fullName, email, phone, password, accountType} = req.body;
        //ensuring nthe fileds aren't empty
        if (!fullName || !email || !password){
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        //Enforcing a strong password length
        if (password.length < 8){
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        //check if someone is already registered with this email
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser){
            return res.status(409).json({
                message: "An account with this emaill already exists"
            });
        }

        //Hash the password 12 rounds so the real password is never stored
        const hashedPassword = await bcrypt.hash(password, 12);

        //Save the new user to MongoDB
        const user = await User.create({
            fullName,
            phone,
            password: hashedPassword,
            email: normalizedEmail,
            accountType: accountType || "customer"
        });


        // Give them their login cookie immediately so they don't have to log in again
        const token = generateToken(user._id);
        res.cookie("token", token, cookieOptions);

        //Send back a success message and their basic profile (never the password!)
        res.status(201).json({
            message: "Account created successfully",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                accountType: user.accountType
            }
        });
     } catch (err) {
        res.status(500).json({ message: "Server error during registration", err: err.message });
     }
};

// LOG IN AN EXISTING USER
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password){
            return res.status(400).json({ message: "Email and password are required" });
        }
        
        const normalizedEmail = email.trim().toLowerCase();

        // Find the user AND explicitly ask MongoDB to include their hidden password
        const user = await User.findOne({ email: normalizedEmail }).select("+password");

        // Check if user exists and if the typed in password matches the hasshes

        if (!user || !(await bcrypt.compare(password, user.password))){
            return res.status(401).json({ message: "Invalid email or password" });
        }

        //create a fresh login cookie
        const token = generateToken(user._id);
        res.cookie("token", token, cookieOptions);

        res.status(200).json({
            message: "Logged in successfully",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                accountType: user.accountType
            }
        });
    } catch(err){
        res.status(500).json({ message: " sever error during login", err: err.message});
    }
};

// LOG OUT A USER

const logout = (req, res) => {
    // Delete the cookiefrom browswer

    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/"
    });
    res.status(200).json({message: "Logged out successfully"});
};

//  GET CURRENT LOGGED-IN USER

const getMe = async (req, res) => {
    // req.user is attached by our 'protect' security guard middleware
    res.status(200).json({ user: req.user});
};

// Export all functions so our routes file can use them

module.exports = { register, login, logout, getMe };