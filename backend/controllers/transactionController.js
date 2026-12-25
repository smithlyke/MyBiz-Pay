const Transaction = require("../models/Transaction");
const Customer = require("../models/Customer");
const Membership = require("../models/Membership");
const Product = require("../models/Product");


//     Verify that the logged-in user belongs to this business
const verifyBusinessAccess = async (userId, businessId) => {
    return await Membership.findOne({ user: userId, business: businessId});
};

// 1.     RECORD A NEW SALE (Cash, Partial Credit, or Full Credit)
const recordSale = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { customerId, productId, quantity, description, totalAmount, amountPaid, paymentMethod } = req.body;
        
        //  Security Check
        const membership = await verifyBusinessAccess(req.user._id, businessId);
        if (!membership) {
            return res.status(403).json({message: "You do not have access to this business"});
        }
        if (!description || totalAmount === undefined || Number(totalAmount) <= 0) {
            return res.status(400).json({message: "Description and a valid total amount are required"});
        }

        const total = Number(totalAmount);
        const paid = Number(amountPaid || 0);

        if ( paid < 0 || paid > total) {
            return res.status(400).json({message: "Amount paid cannot be negative or exceed total amount" });
        }

        const creditAmount = total - paid;

        //   If theere is unpaid credit, a specific customer Must be selected!
        if (creditAmount > 0 && !customerId) {
            return res.status(400).json({
                message: "Please select a customer when recording a credit or partial-payment sale"
            });
        }

        let finalDescription = description;
        const qty = Number(quantity || 1);

        if (productId) {
            const product = await Product.findOne({ _id: productId, business: businessId });
             if (!product) {
            return res.status(404).json({ message: "Selected product not found" });
        }
        
        if (product.stockQuantity < qty) {
            return res.status(400).json({
                message: `Insufficient stock for "${product.name}" (Only ${product.stockQuantity})`
            });
        }
        product.stockQuantity -= qty;
        await product.save();
        finalDescription = `${qty}x ${product.name}${description ? ` -${description}` : ""}`;
        }
       
        
        // Create the transaction record
        const transaction = await Transaction.create({
            business: businessId,
            customer: customerId || null,
            recordedBy: req.user._id,
            type: "sale",
            description: finalDescription,
            totalAmount: total,
            amountPaid: paid,
            creditAmount,
            paymentMethod: paymentMethod || (creditAmount > 0 ? "credit" : "cash")
        });

            //     If a customer was selected, update their running Naira totals
            if (customerId) {
                const customer = await Customer.findOne({ _id: customerId, business: businessId });
                if (customer) {
                    customer.totalPurchases += total;
                    customer.totalPaid += paid;
                    customer.balanceOwed += creditAmount;
                    await customer.save();
                }
            }

            res.status(201).json({
                message: creditAmount > 0
                ? `Sale recorded! ₦${creditAmount.toLocaleString()} added to customer balance.`
                : "Full sale recorded successfully",
                transaction
            });
    }catch (err)  {
        res.status(500).json({ message: "Error recording sale", error: err.message });
    }
};

//   Record A Custmer Debt Payment
const recordPayment = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { customerId, amountPaid, paymentMethod, description } = req.body;

        const membership = await verifyBusinessAccess(req.user._id, businessId)
        if (!membership) {
            return res.status(403).json({message: "You do not have access to this business"});
        }

        const paid = Number(amountPaid);
        if (!customerId || !paid || paid <= 0) {
            return res.status(400).json({message: "Customer and a valid payment amount are required"});
        }

        const customer = await Customer.findOne({ _id: customerId, business: businessId });
        if (!customer) {
            return res.status(404).json({message: "Customer not found in this business"});
        }
        if (paid > customer.balanceOwed) {
            return res.status(400).json({
                message: `Payment (₦${paid.toLocaleString()}) exceeds customer's owed balance (₦${customer.balanceOwed.toLocaleString()})`
            });
        }

        //   Record the payment transaction
        const transaction = await Transaction.create({
            business: businessId,
            customer: customerId,
            recordedBy: req.user._id,
            type: "payment",
            description: description || "Debt repayment",
            totalAmount: 0,
            amountPaid: paid,
            creditAmount: 0,
            paymentMethod: paymentMethod || "transfer"

        });

        //Deduct the payment from the customer's owed balance
        customer.totalPaid += paid;
        customer.balanceOwed -=paid;
        await customer.save();

        res.status(201).json({
            message: `Payment of ₦${paid.toLocaleString()} Recorded! Reamaining balance: ₦${customer.balanceOwed.toLocaleString()}`
        });
    } catch (err) {
        res.status(500).json({message: "Error recording payment", error: err.message});
    }
};

// 3. GET ALL TRANSACTIONS FOR A BUSINESS
const getBusinessTransactions = async (req, res) => {
    try {
        const { businessId } = req.params;

        const membership = await verifyBusinessAccess(req.user._id, businessId) ;
        if (!membership) {
            return res.status(403).json({ message: "You do not have access to this businessId"})
        }

        const transactions = await Transaction.find({ business: businessId })
        .populate("customer", "fullName phone")
        .populate("recordedBy", "fullName")
        .sort({ createdAt: -1 });

        res.status(200).json({ transactions });

    } catch(err) {
        res.status(500).json({ message: "Error fetching transactions", error: err.message });
    }
};

module.exports = {
    recordSale,
    recordPayment,
    getBusinessTransactions
};