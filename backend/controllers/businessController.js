const Business = require("../models/Business");
const Membership =require("../models/Membership");
const User =require("../models/User");
const generateBusinessId = require("../utils/generateBusinessId");

//   CREATE A NEW BUSINESS

const createBusiness = async (req, res) => {
    try {
        const { name, businessType, phone, email, address }= req.body;
        if (!name) {
            return res.status(400).json({ message: "Bussiness name is required"});
        }

        //  Generate a unique PB-code

        let businessId = generateBusinessId();
        while (await Business.findOne({ businessId })) {
            businessId = generateBusinessId();
        }

        //  Save new business to mongoDB
        const business = await Business.create({
            name,
            businessId,
            businessType: businessType || "General",
            owner: req.user._id,
            phone,
            email,
            address
        });

        //  Automatically create a member giving the creator full owner permissions
        await Membership.create({
            user: req.user._id,
            business: business._id,
            role: "owner",
            permissions: {
                manageSales: true,
                manageCustomers: true,
                manageInventory: true,
                managePayments: true,
                viewReports: true
            }
        });

        //  If  originally registered as "customer", upgrade to both
        if (req.user.accountType === "customer") {
            await User.findByIdAndUpdate(req.user._id, { accountType: "both" });
        }
        res.status(201).json({
            message: "Business created successfully",
            business
        });
    } catch (err) {
        res.status(500).json({ message: "Error creating business", error: err.message })
    }
};

const getMyBusinesses = async (req, res) => {
  try {
    const memberships = await Membership.find({ user: req.user._id }).populate("business");
    res.status(200).json({ memberships });
  } catch (err) {
    res.status(500).json({ message: "Error fetching businesses", error: err.message });
  }
};


module.exports = { createBusiness, getMyBusinesses };