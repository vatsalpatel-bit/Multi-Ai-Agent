import mongoose from "mongoose";
import { getAgentPrice } from "../config/agentPricing.js";
import Reservation from "../models/reservation.model.js";
import Wallet from "../models/wallet.model.js";
import Transaction from "../models/transaction.model.js";

export const reserveTokens = async ({ userId, requestId, agent, }) => {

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

export const releaseTokens = async ({
    userId,
    requestId,
}) => {

    return mongoose.connection.transaction(async (session) => {

        // 1. Find reservation
        const reservation = await Reservation.findOne({
            userId,
            requestId,
        }).session(session);

        if (!reservation) {
            throw new Error("RESERVATION_NOT_FOUND");
        }

        // 2. Handle duplicate release
        if (
            reservation.status === "RELEASED" ||
            reservation.status === "EXPIRED"
        ) {
            return {
                duplicate: true,
                requestId,
                status: reservation.status,
                tokensReleased: reservation.tokens,
            };
        }

        // 3. Prevent release after consumption
        if (reservation.status === "CONSUMED") {
            throw new Error("TOKENS_ALREADY_CONSUMED");
        }

        // 4. Get original reserved amount
        const tokens = reservation.tokens;

        if (!Number.isSafeInteger(tokens) || tokens <= 0) {
            throw new Error("INVALID_RESERVATION_AMOUNT");
        }

        // 5. Atomically change reservation status
        const updatedReservation =
            await Reservation.findOneAndUpdate(
                {
                    _id: reservation._id,
                    userId,
                    status: "RESERVED",
                },
                {
                    $set: {
                        status: "RELEASED",
                        completedAt: new Date(),
                        reason: "REQUEST_PROCESSING_FAILED",
                    },
                },
                {
                    returnDocument: "after",
                    session,
                    runValidators: true,
                }
            );

        if (!updatedReservation) {
            throw new Error("INVALID_RESERVATION_STATE");
        }

        // 6. Restore wallet balance
        const wallet = await Wallet.findOneAndUpdate(
            {
                userId,
                reservedTokens: { $gte: tokens },
            },
            {
                $inc: {
                    remainingTokens: tokens,
                    reservedTokens: -tokens,
                    version: 1,
                },
            },
            {
                returnDocument: "after",
                session,
            }
        );

        if (!wallet) {
            throw new Error("WALLET_BALANCE_INCONSISTENT");
        }

        // 7. Create transaction history
        await Transaction.create(
            [
                {
                    userId,
                    reservationId: reservation._id,
                    referenceId: `agent:${requestId}`,
                    type: "RELEASE",
                    tokens,
                    balanceBefore:
                        wallet.remainingTokens - tokens,
                    balanceAfter:
                        wallet.remainingTokens,
                    description:
                        `Released tokens for ${reservation.agent}`,
                },
            ],
            { session }
        );

        // 8. Return result
        return {
            duplicate: false,
            requestId,
            status: "RELEASED",
            tokensReleased: tokens,
            remainingTokens: wallet.remainingTokens,
            reservedTokens: wallet.reservedTokens,
            version: wallet.version,
        };
    });
};

export const consumeTokens = async ({
    userId,
    requestId,
}) => {

    return mongoose.connection.transaction(async (session) => {

        // 1. Find reservation
        const reservation = await Reservation.findOne({
            userId,
            requestId,
        }).session(session);

        if (!reservation) {
            throw new Error("RESERVATION_NOT_FOUND");
        }

        // 2. Handle duplicate consumption
        if (reservation.status === "CONSUMED") {

            const wallet = await Wallet.findOne({
                userId,
            })
                .select("remainingTokens reservedTokens version")
                .session(session)
                .lean();

            if (!wallet) {
                throw new Error("WALLET_NOT_FOUND");
            }

            return {
                duplicate: true,
                requestId,
                status: "CONSUMED",
                tokensUsed: reservation.tokens,
                remainingTokens: wallet.remainingTokens,
                reservedTokens: wallet.reservedTokens,
                totalTokens: wallet.totalTokens,
                version: wallet.version,
            };
        }

        // 3. Prevent consumption after release
        if (reservation.status === "RELEASED") {
            throw new Error("TOKENS_ALREADY_RELEASED");
        }

        // 4. Prevent consumption after expiration
        if (reservation.status === "EXPIRED") {
            throw new Error("RESERVATION_EXPIRED");
        }

        // 5. Get original reserved amount
        const tokens = reservation.tokens;

        if (!Number.isSafeInteger(tokens) || tokens <= 0) {
            throw new Error("INVALID_RESERVATION_AMOUNT");
        }

        // 6. Atomically update reservation status
        const updatedReservation =
            await Reservation.findOneAndUpdate(
                {
                    _id: reservation._id,
                    userId,
                    status: "RESERVED",
                },
                {
                    $set: {
                        status: "CONSUMED",
                        completedAt: new Date(),
                    },
                },
                {
                    returnDocument: "after",
                    session,
                    runValidators: true,
                }
            );

        if (!updatedReservation) {
            throw new Error("INVALID_RESERVATION_STATE");
        }

        // 7. Consume reserved tokens
        const wallet = await Wallet.findOneAndUpdate(
            {
                userId,
                reservedTokens: { $gte: tokens },
            },
            {
                $inc: {
                    reservedTokens: -tokens,
                    totalConsumed: tokens,
                    version: 1,
                },
            },
            {
                returnDocument: "after",
                session,
            }
        );

        if (!wallet) {
            throw new Error("WALLET_BALANCE_INCONSISTENT");
        }

        // 8. Create transaction history
        await Transaction.create(
            [
                {
                    userId,
                    reservationId: reservation._id,
                    referenceId: `agent:${requestId}`,
                    type: "CONSUME",
                    tokens,
                    balanceBefore: wallet.remainingTokens,
                    balanceAfter: wallet.remainingTokens,
                    description:
                        `Consumed tokens for ${reservation.agent}`,
                },
            ],
            { session }
        );

        // 9. Return consumption information
        return {
            duplicate: false,
            requestId,
            agent: reservation.agent,
            status: "CONSUMED",
            tokensUsed: tokens,
            remainingTokens: wallet.remainingTokens,
            reservedTokens: wallet.reservedTokens,
            totalTokens: wallet.totalTokens,
            version: wallet.version,
        };
    });
};  