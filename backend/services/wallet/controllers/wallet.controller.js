import Wallet from "../models/wallet.model.js";

export const getOrCreateWallet = async (req, res) => {
    try {

        console.log("Auth request reach");
        const userId = req.headers["x-user-id"];
        const userType = req.headers["x-user-type"];

        if (!userId || userType !== 'user') {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        };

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