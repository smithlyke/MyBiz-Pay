const Customer = require("../models/Customer");
const Business = require("../models/Business");
const Membership = require("../models/Membership");

// Helper: Verify that the logged-in user is a member of this business
const verifyBusinessAccess = async (userId, businessMongoId) => {
  return await Membership.findOne({ user: userId, business: businessMongoId });
};

// 1. ADD A NEW CUSTOMER TO A BUSINESS (Business Owner / Staff)
const addCustomer = async (req, res) => {
  try {
    const { businessId } = req.params; // MongoDB _id of the business
    const { fullName, phone, email, address, notes } = req.body;

    if (!fullName) {
      return res.status(400).json({ message: "Customer name is required" });
    }

    //         check if the logged-in user belong to this business?
    const membership = await verifyBusinessAccess(req.user._id, businessId);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this business" });
    }

    const customer = await Customer.create({
      business: businessId,
      fullName,
      phone,
      email,
      address,
      notes
    });

    res.status(201).json({
      message: "Customer added successfully",
      customer
    });
  } catch (err) {
    //       Handle duplicate phone number (MongoDB error code 11000)
    if (err.code === 11000) {
      return res.status(409).json({
        message: "A customer with this phone number already exists in this business"
      });
    }
    res.status(500).json({ message: "Error adding customer", error: err.message });
  }
};

//       GET ALL CUSTOMERS FOR A 4SPECIFIC BUSINESS (With optional search)
const getBusinessCustomers = async (req, res) => {
  try {
    const { businessId } = req.params;
    const { search } = req.query;

    const membership = await verifyBusinessAccess(req.user._id, businessId);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this business" });
    }

    //      always filter by this specific business
    const filter = { business: businessId };

    // If user typed a search term, match against fullName or phone (case-insensitive)
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } }
      ];
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ customers });
  } catch (err) {
    res.status(500).json({ message: "Error fetching customers", error: err.message });
  }
};

// 3. CUSTOMER SELF-CONNECT: Link a registered user to a shop using its PB-XXXXXX code
const connectToBusiness = async (req, res) => {
  try {
    const { businessCode } = req.body; // e.g. "PB-482910"

    if (!businessCode) {
      return res.status(400).json({ message: "Please enter a valid Business ID (e.g. PB-123456)" });
    }

    // Find the business using its human-friendly PB-XXXXXX code
    const business = await Business.findOne({ businessId: businessCode.trim().toUpperCase() });
    if (!business) {
      return res.status(404).json({ message: "No business found with that ID" });
    }

    // Check if this user is already linked to this business
    let customer = await Customer.findOne({
      business: business._id,
      linkedUser: req.user._id
    });

    if (customer) {
      return res.status(409).json({ message: `You are already connected to ${business.name}` });
    }

    // Check if the business owner already added this customer by phone or email earlier!
    if (req.user.phone || req.user.email) {
      const existingRecord = await Customer.findOne({
        business: business._id,
        $or: [
          ...(req.user.phone ? [{ phone: req.user.phone }] : []),
          ...(req.user.email ? [{ email: req.user.email }] : [])
        ]
      });

      if (existingRecord) {
        existingRecord.linkedUser = req.user._id;
        await existingRecord.save();
        return res.status(200).json({
          message: `Connected to your existing customer profile at ${business.name}!`,
          business,
          customer: existingRecord
        });
      }
    }

    // Otherwise, create a fresh customer record linked to this user
    customer = await Customer.create({
      business: business._id,
      linkedUser: req.user._id,
      fullName: req.user.fullName,
      phone: req.user.phone,
      email: req.user.email
    });

    res.status(201).json({
      message: `Successfully connected to ${business.name}!`,
      business,
      customer
    });
  } catch (err) {
    res.status(500).json({ message: "Error connecting to business", error: err.message });
  }
};

// 4. GET ALL SHOPS A CUSTOMER IS CONNECTED TO (For the Customer view)
const getMyConnectedShops = async (req, res) => {
  try {
    const connections = await Customer.find({ linkedUser: req.user._id }).populate("business");
    res.status(200).json({ connections });
  } catch (err) {
    res.status(500).json({ message: "Error fetching connected shops", error: err.message });
  }
};

module.exports = {
  addCustomer,
  getBusinessCustomers,
  connectToBusiness,
  getMyConnectedShops
};
