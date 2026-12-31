import mongoose from "mongoose";
import Wallet from "../models/wallet.model.js";
import { getMinAgentPrice } from "../config/agentPricing.js";
import { consumeTokens, releaseTokens, reserveTokens } from "../services/token.service.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import Reservation from "../models/reservation.model.js";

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
                        totalConsumed: existing.totalConsumed,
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
            minimumRequired: getMinAgentPrice,
        });

    } catch (error) {
        console.error("Check balance error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export const reserveBalance = async (req, res) => {
    try {
        const {
            userId,
            requestId,
            agent,
        } = req.body ?? {};

        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        if (
            typeof requestId !== "string" ||
            !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID",
            });
        }

        if (typeof agent !== "string" || !agent.trim()) {
            return res.status(400).json({
                success: false,
                message: "Invalid agent",
            });
        }

        const result = await reserveTokens({
            userId,
            requestId,
            agent,

        })

        if (result.duplicate) {
            return res.status(409).json({
                success: false,
                message: "Request already submitted",
                ...result,
            });
        }

        return res.status(201).json({
            success: true,
            message: "Tokens reserved successfully",
            ...result,
        });

    } catch (error) {
        const errors = {
            INVALID_AGENT: {
                status: 400,
                message: "Invalid agent",
            },

            INSUFFICIENT_TOKENS: {
                status: 402,
                message: "Insufficient tokens",
            },

            WALLET_NOT_FOUND: {
                status: 404,
                message: "Wallet not found",
            },

            REQUEST_ID_CONFLICT: {
                status: 409,
                message: "Request ID conflict",
            },
        };

        const knownError = Object.hasOwn(errors, error.message)
            ? errors[error.message]
            : null;

        if (knownError) {
            return res.status(knownError.status).json({
                success: false,
                message: knownError.message,
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Duplicate operation",
            });
        }

        console.error("Reserve error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
}

export const releaseBalance = async (req, res) => {
    try {

        const { userId, requestId } = req.body ?? {};

        // Validate user ID
        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        // Validate request ID
        if (
            typeof requestId !== "string" ||
            !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID",
            });
        }

        // Execute release operation
        const result = await releaseTokens({
            userId,
            requestId,
        });

        return res.status(200).json({
            success: true,
            message: result.duplicate
                ? "Tokens already released"
                : "Tokens released successfully",
            ...result,
        });

    } catch (error) {

        if (error.message === "RESERVATION_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Reservation not found",
            });
        }

        if (error.message === "TOKENS_ALREADY_CONSUMED") {
            return res.status(409).json({
                success: false,
                message: "Tokens already consumed",
            });
        }

        if (error.message === "INVALID_RESERVATION_STATE") {
            return res.status(409).json({
                success: false,
                message: "Invalid reservation state",
            });
        }

        console.error(
            "Release balance error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to release tokens",
        });
    }
};


export const consumeBalance = async (req, res) => {
    try {

        const { userId, requestId } = req.body ?? {};

        // 1. Validate user ID
        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        // 2. Validate request ID
        if (
            typeof requestId !== "string" ||
            !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID",
            });
        }

        // 3. Execute consumption
        const result = await consumeTokens({
            userId,
            requestId,
        });

        // 4. Return response
        return res.status(200).json({
            success: true,
            message: result.duplicate
                ? "Tokens already consumed"
                : "Tokens consumed successfully",
            ...result,
        });

    } catch (error) {

        const errors = {

            RESERVATION_NOT_FOUND: {
                status: 404,
                message: "Reservation not found",
            },

            WALLET_NOT_FOUND: {
                status: 404,
                message: "Wallet not found",
            },

            TOKENS_ALREADY_RELEASED: {
                status: 409,
                message: "Tokens already released",
            },

            RESERVATION_EXPIRED: {
                status: 409,
                message: "Reservation expired",
            },

            INVALID_RESERVATION_STATE: {
                status: 409,
                message: "Invalid reservation state",
            },
        };

        if (Object.hasOwn(errors, error.message)) {

            const knownError = errors[error.message];

            return res.status(knownError.status).json({
                success: false,
                message: knownError.message,
            });
        }

        console.error(
            "Consume balance error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};


dayjs.extend(utc);
dayjs.extend(timezone);

export const getTokenStatus = async (req, res) => {
    try {

        const userId = req.headers["x-user-id"];
        const userType = req.headers["x-user-type"];

        if (!userId || userType !== "user") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const { days = "7" } = req.query;

        if (!["7", "30"].includes(days)) {
            return res.status(400).json({
                success: false,
                message: "Days must be either 7 or 30",
            });
        }

        const numberOfDays = Number(days);
        const zone = "Asia/Kolkata";

        const today = dayjs().tz(zone).startOf("day");
        const startDate = today.subtract(numberOfDays - 1, "day");
        const endDate = today.add(1, "day");

        const [wallet, usage] = await Promise.all([

            Wallet.findOne({ userId })
                .select("totalTokens remainingTokens -_id")
                .lean(),

            Reservation.aggregate([
                {
                    $match: {
                        userId: new mongoose.Types.ObjectId(userId),
                        status: "CONSUMED",
                        completedAt: {
                            $gte: startDate.toDate(),
                            $lt: endDate.toDate(),
                        },
                    },
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$completedAt",
                                timezone: zone,
                            },
                        },
                        usedTokens: { $sum: "$tokens" },
                    },
                },
            ]),
        ]);

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found",
            });
        }

        const usageMap = new Map(
            usage.map(item => [item._id, item.usedTokens])
        );

        const usageHistory = Array.from(
            { length: numberOfDays },
            (_, i) => {
                const date = startDate.add(i, "day");

                return {
                    date: date.format("MMM DD"),
                    usedTokens: usageMap.get(date.format("YYYY-MM-DD")) ?? 0,
                };
            }
        );

        return res.status(200).json({
            success: true,
            data: {
                ...wallet,
                usageHistory,
            },
        });

    } catch (error) {
        console.error("TOKEN STATUS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch token status",
        });
    }
};

export const tokenPercentage = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const userType = req.headers["x-user-type"];

        if (!userId || userType !== "user") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const tokens = await Wallet.findOne({ userId }).select("totalTokens  remainingTokens -_id").lean();

        if (!tokens) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found",
            });
        };

        return res.status(200).json({
            success: true,
            tokens,
        })
    } catch (error) {
        console.error("TOKEN PERCENTAGE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tokens",
        });
    }
}






