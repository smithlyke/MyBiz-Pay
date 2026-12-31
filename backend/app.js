
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const businessRoutes = require("./routes/businessRoutes");
const customerRoutes = require("./routes/customerRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const productRoutes = require("./routes/productRoutes");


const app = express();
app.set("trust proxy", 1);




// Security headers
app.use(helmet());

// Allow our React frontend to send cookies and talk to this backend
const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);


// Limit repeated requests to prevent spam/abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // Max 100 requests per IP per 15 minutes
});
app.use("/api/", limiter);

// Teach Express how to read JSON data and browser cookies
app.use(express.json());
app.use(cookieParser());

// Simple health-check URL so we can test our server in the browser!
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "OK", message: "PayBack API is running" });
});

// Connect our route files to specific URL prefixes
app.use("/api/auth", authRoutes);
app.use("/api/businesses", businessRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/products", productRoutes);



module.exports = app;
