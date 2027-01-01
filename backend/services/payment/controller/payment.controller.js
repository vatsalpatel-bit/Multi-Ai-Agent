import mongoose from "mongoose";
import Plans from "../models/plans.model.js";
import Purchase from "../models/purchase.model.js";
import razorpay from "../config/razorpay.js";

export const createOrder = async (req, res) => {
    try {
        // 1. Get authenticated user details
        const userId = req.headers["x-user-id"];
        const userType = req.headers["x-user-type"];

        const { planId } = req.body ?? {};

        // 2. Validate authentication
        if (!userId || userType !== "user") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        // 3. Validate user ID
        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        // 4. Validate plan ID
        if (!mongoose.isObjectIdOrHexString(planId)) {
            return res.status(400).json({
                success: false,
                message: "Valid plan ID is required",
            });
        }

        // 5. Fetch plan
        const plan = await Plans.findById(planId).lean();

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found",
            });
        }

        // 6. Prepare purchase details
        const amount = Math.round(plan.price * 100);
        const tokens = plan.token;
        const currency = "INR";

        // 7. Validate price
        if (
            !Number.isSafeInteger(amount) ||
            amount < 100 ||
            amount / 100 !== plan.price
        ) {
            return res.status(422).json({
                success: false,
                message: "Invalid plan price",
            });
        }

        // 8. Validate tokens
        if (
            !Number.isSafeInteger(tokens) ||
            tokens <= 0
        ) {
            return res.status(422).json({
                success: false,
                message: "Invalid plan tokens",
            });
        }

        // 9. Generate local purchase ID
        const purchaseId = new mongoose.Types.ObjectId();

        // 10. Create Razorpay order
        let order;

        try {
            order = await razorpay.orders.create({
                amount,
                currency,
                receipt: purchaseId.toString(),
            });
        } catch (error) {
            console.error(
                "RAZORPAY ORDER ERROR:",
                error.statusCode,
                error.error?.code
            );

            return res.status(502).json({
                success: false,
                message: "Unable to create Razorpay order",
            });
        }

        // 11. Validate Razorpay response
        if (
            !order?.id ||
            Number(order.amount) !== amount ||
            order.currency !== currency
        ) {
            return res.status(502).json({
                success: false,
                message: "Invalid payment provider response",
            });
        }

        // 12. Save purchase
        await Purchase.create({
            _id: purchaseId,
            userId,
            planId,
            amount,
            tokens,
            currency,
            orderId: order.id,
        });

        // 13. Return checkout details
        return res.status(201).json({
            success: true,
            keyId: process.env.RAZORPAY_KEY_ID,
            orderId: order.id,
            amount,
            currency,
            tokens,
        });

    } catch (error) {
        console.error(
            "CREATE ORDER ERROR:",
            error.name,
            error.code
        );

        return res.status(500).json({
            success: false,
            message: "Failed to create purchase",
        });
    }
};