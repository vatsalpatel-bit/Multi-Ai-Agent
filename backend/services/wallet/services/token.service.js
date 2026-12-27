import mongoose from "mongoose";
import { getAgentPrice } from "../config/agentPricing.js";
import Reservation from "../models/reservation.model.js";
import Wallet from "../models/wallet.model.js";

export const reserveTokens = async ({ userId, agent, requestId }) => {
    const tokens = getAgentPrice(agent);

    return mongoose.connection.transaction(async (session) => {
        const existingReservation = await Reservation.findOne({
            userId,
            requestId,
        }).session(session);

        if (existingReservation) {
            if (existingReservation.agent !== agent) {
                throw new Error("REQUEST_ID_CONFLICT");
            }

            return {
                duplicate: true,
                reservationId: existingReservation._id,
                requestId,
                status: existingReservation.status,
                tokens: existingReservation.tokens,
            }
        };

        const wallet = await Wallet.findOneAndUpdate({
            userId,
            remainingTokens: { $gte: tokens }
        },
            {
                $inc: {
                    remainingTokens: -tokens,
                    reservedTokens: tokens,
                    version: 1
                }
            },
            {
                returnDocument: "after",
                session,
            });

        if (!wallet) {
            const exist = await Wallet.findOne({ userId }).session(session);
            if (!exist) {
                throw new Error("Wallet_not_found")
            }
            throw new Error("INSUFFICIENT_TOKENS");
        };
        // 6. Create reservation
        const [reservation] = await Reservation.create(
            [
                {
                    userId,
                    requestId,
                    agent,
                    tokens,
                    status: "RESERVED",
                    expiresAt: new Date(
                        Date.now() + 10 * 60 * 1000
                    ),
                },
            ],
            { session }
        );

        // 7. Create transaction history
        await Transaction.create(
            [
                {
                    userId,
                    reservationId: reservation._id,
                    referenceId: `agent:${requestId}`,
                    type: "RESERVE",
                    tokens,
                    balanceBefore:
                        wallet.remainingTokens + tokens,
                    balanceAfter:
                        wallet.remainingTokens,
                    description: `Reserved tokens for ${agent}`,
                },
            ],
            { session }
        );

        // 8. Return reservation information
        return {
            duplicate: false,
            reservationId: reservation._id,
            requestId,
            agent,
            tokens,
            remainingTokens: wallet.remainingTokens,
            reservedTokens: wallet.reservedTokens,
            status: "RESERVED",
            version: wallet.version,
        };

    })

}