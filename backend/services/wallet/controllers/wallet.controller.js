import mongoose from "mongoose";
import Wallet from "../models/wallet.model.js";
import { getMinAgentPrice } from "../config/agentPricing.js";

export const getOrCreateWallet = async (req, res) => {
    try {
        const userId = req.body.userId;
        const wallet = await Wallet.findOneAndUpdate(
            { userId },
            {
                $setOnInsert: {    // Insert field when when new document create
                    userId: userId,
                    totalTokens: 0,
                    remainingTokens: 0,
                    reservedTokens: 0,
                    totalConsumed: 0,
                    version: 0
                }
            },
            {
                upsert: true,              // Create if not found
                setDefaultsOnInsert: true,  // Apply schema defaults on insert
                runValidators: true,        // Run schema validators
                returnDocument: "after",    // Return the document
            }
        );

        return res.status(200).json({
            success: true,
            wallet: {
                totalTokens: wallet.totalTokens,
                remainingTokens: wallet.remainingTokens,
                reservedTokens: wallet.reservedTokens,
                totalConsumed: wallet.totalConsumed,
            }
        })

    } catch (error) {
        if (error.code === 11000) {     // two request access wallet at same time

            const existing = await Wallet.findOne({ userId: req.headers["x-user-id"] });

            if (existing) {

                return res.status(200).json({
                    success: true,
                    wallet: {
                        totalTokens: existing.totalTokens,
                        remainingTokens: existing.remainingTokens,
                        reservedTokens: existing.reservedTokens,
                        totalConsumed: existingt.totalConsumed,
                    }
                })
            }
        };
        console.log("Create wallet error", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        })
    }
}

export const checkBalance = async (req, res) => {
    try {
        const { userId } = req.body ?? {};

        // 1. Validate user ID
        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        // 2. Find wallet
        const wallet = await Wallet.findOne({ userId })
            .select("remainingTokens")
            .lean();

        // 3. Check wallet existence
        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found",
            });
        };

        // 4. Check minimum balance
        if (wallet.remainingTokens < getMinAgentPrice) {
            return res.status(402).json({
                success: false,
                message: "Insufficient tokens",
                remainingTokens: wallet.remainingTokens,
                requiredTokens: getMinAgentPrice,
            });
        };

        // 5. Return eligibility
        return res.status(200).json({
            success: true,
            message: "Eligible to execute router",
            remainingTokens: wallet.remainingTokens,
            minimumRequired: MIN_AGENT_PRICE,
        });

    } catch (error) {
        console.error("Check balance error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};







