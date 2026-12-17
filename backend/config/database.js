const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");
    //console.log (`mongoDB connected: ${conn.connection.name} at ${conn.connection.host}`);
  } catch (error) {
    // If the password or internet connection fails, print the exact reason
    console.error("MongoDB connection failed:", error.message);

    // Stop the server immediately (1 means "exit with error") because the app can't work without a database
    process.exit(1);
  }
};

// Export this function so server.js can use it when starting up
module.exports = connectDB;
