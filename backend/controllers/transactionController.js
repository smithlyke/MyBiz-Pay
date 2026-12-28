const Transaction = require("../models/Transaction");
const Customer = require("../models/Customer");
const Membership = require("../models/Membership");
const Product = require("../models/Product");


//     Verify that the logged-in user belongs to this business
const verifyBusinessAccess = async (userId, businessId) => {
    return await Membership.findOne({ user: userId, business: businessId });
};

// 1.     RECORD A NEW SALE (Cash, Partial Credit, or Full Credit)
const recordSale = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { customerId, productId, quantity, description, totalAmount, amountPaid, paymentMethod } = req.body;

        //  Security Check
        const membership = await verifyBusinessAccess(req.user._id, businessId);
        if (!membership) {
            return res.status(403).json({ message: "You do not have access to this business" });
        }

        if (!description || totalAmount === undefined || Number(totalAmount) <= 0) {
            return res.status(400).json({ message: "Description and a valid total amount are required" });
        }

        const total = Number(totalAmount);
        const paid = Number(amountPaid || 0);

        if (isNaN(total) || isNaN(paid) || paid < 0) {
            return res.status(400).json({ message: "Amount paid cannot be negative" });
        }

        // Look up registered customer if customerId is provided
        let customer = null;
        if (customerId) {
            customer = await Customer.findOne({ _id: customerId, business: businessId });
            if (!customer) {
                return res.status(404).json({ message: "Selected customer not found in this business" });
            }
        }

        // Rule 1: Walk-in (unregistered) customers must pay the exact total amount (no credit, no overpayment)
        if (!customer && paid !== total) {
            return res.status(400).json({
                message: "Walk-in customers must pay the exact total amount. Please select or register the customer for credit or debt payments."
            });
        }

        // Rule 2: Registered customers can pay up to current sale + their existing debt
        const previousDebt = customer ? Number(customer.balanceOwed || 0) : 0;
        const maxPayable = total + previousDebt;

        if (customer && paid > maxPayable) {
            return res.status(400).json({
                message: `Amount paid (₦${paid.toLocaleString()}) exceeds total payable balance (₦${maxPayable.toLocaleString()})`
            });
        }

        // Split payment between current sale and past debt spillover
        const paidTowardSale = Math.min(paid, total);
        const creditAmount = Math.max(0, total - paid);
        const debtRepayment = Math.max(0, paid - total);

        // Validate and deduct product stock ONLY after payment checks pass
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
            finalDescription = `${qty}x ${product.name}${description ? ` - ${description}` : ""}`;
        }

        // Create the sale transaction record
        const transaction = await Transaction.create({
            business: businessId,
            customer: customer ? customer._id : null,
            recordedBy: req.user._id,
            type: "sale",
            description: finalDescription,
            totalAmount: total,
            amountPaid: paidTowardSale,
            creditAmount,
            paymentMethod: paymentMethod || (creditAmount > 0 ? "credit" : "cash")
        });

        // Update customer's running Naira totals and log spillover debt payment if they overpaid
        if (customer) {
            customer.totalPurchases = Number(customer.totalPurchases || 0) + total;
            customer.totalPaid = Number(customer.totalPaid || 0) + paid;
            customer.balanceOwed = previousDebt + creditAmount - debtRepayment;
            await customer.save();

            if (debtRepayment > 0) {
                await Transaction.create({
                    business: businessId,
                    customer: customer._id,
                    recordedBy: req.user._id,
                    type: "payment",
                    description: `Debt payment bundled with sale (${finalDescription})`,
                    totalAmount: 0,
                    amountPaid: debtRepayment,
                    creditAmount: 0,
                    paymentMethod: paymentMethod && paymentMethod !== "credit" ? paymentMethod : "cash"
                });
            }
        }

        let responseMessage = "Full sale recorded successfully";
        if (creditAmount > 0) {
            responseMessage = `Sale recorded! ₦${creditAmount.toLocaleString()} added to customer balance.`;
        } else if (debtRepayment > 0) {
            responseMessage = `Sale recorded! Extra ₦${debtRepayment.toLocaleString()} applied toward existing debt. Remaining balance: ₦${customer.balanceOwed.toLocaleString()}`;
        }

        res.status(201).json({
            message: responseMessage,
            transaction
        });
    } catch (err) {
        res.status(500).json({ message: "Error recording sale", error: err.message });
    }
};

// 2. RECORD A CUSTOMER DEBT PAYMENT
const recordPayment = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { customerId, amountPaid, paymentMethod, description } = req.body;

        const membership = await verifyBusinessAccess(req.user._id, businessId);
        if (!membership) {
            return res.status(403).json({ message: "You do not have access to this business" });
        }

        const paid = Number(amountPaid);
        if (!customerId || !paid || paid <= 0) {
            return res.status(400).json({ message: "Customer and a valid payment amount are required" });
        }

        const customer = await Customer.findOne({ _id: customerId, business: businessId });
        if (!customer) {
            return res.status(404).json({ message: "Customer not found in this business" });
        }
        if (paid > customer.balanceOwed) {
            return res.status(400).json({
                message: `Payment (₦${paid.toLocaleString()}) exceeds customer's owed balance (₦${customer.balanceOwed.toLocaleString()})`
            });
        }

        // Record the payment transaction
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

        // Deduct the payment from the customer's owed balance
        customer.totalPaid = Number(customer.totalPaid || 0) + paid;
        customer.balanceOwed = Number(customer.balanceOwed || 0) - paid;
        await customer.save();

        res.status(201).json({
            message: `Payment of ₦${paid.toLocaleString()} recorded! Remaining balance: ₦${customer.balanceOwed.toLocaleString()}`,
            transaction
        });
    } catch (err) {
        res.status(500).json({ message: "Error recording payment", error: err.message });
    }
};

// 3. GET ALL TRANSACTIONS FOR A BUSINESS
const getBusinessTransactions = async (req, res) => {
    try {
        const { businessId } = req.params;

        const membership = await verifyBusinessAccess(req.user._id, businessId);
        if (!membership) {
            return res.status(403).json({ message: "You do not have access to this business" });
        }

        const transactions = await Transaction.find({ business: businessId })
            .populate("customer", "fullName phone")
            .populate("recordedBy", "fullName")
            .sort({ createdAt: -1 });

        res.status(200).json({ transactions });
    } catch (err) {
        res.status(500).json({ message: "Error fetching transactions", error: err.message });
    }
};


const getMyShopTransactions = async (req, res) => {
    try {
        const { businessId } = req.params;

        // Find this user's customer profile inside the selected business
        const customerRecord = await Customer.findOne({
            business: businessId,
            linkedUser: req.user._id
        });

        if ( !customerRecord ) {
            return res.status(404).json({ message: " You are not connected to this business" });
        }

        const transactions = await Transaction.find({
            business: businessId,
            customer: customerRecord._id
        }).sort({ createdAt: -1});

        res.status(200).json({ customer: customerRecord, transactions });
    } catch (err) {
        res.status(500).json({ message: "Error fetching your receipts", error: err.message });
    }
}
module.exports = {
    recordSale,
    recordPayment,
    getBusinessTransactions,
    getMyShopTransactions
};