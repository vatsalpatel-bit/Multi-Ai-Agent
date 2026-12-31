
import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            unique: true,
            index: true,
        },

        totalTokens: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: {
                validator: Number.isSafeInteger,
                message: "Total tokens must be a safe integer",
            },
        },

        remainingTokens: {
                    type: Number,
                    required: true,
                    default: 0,
                    min: 0,
                    validate: {
                        validator: Number.isSafeInteger,
                        message: "Remaining tokens must be a safe integer",
                    },
        },

        reservedTokens: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: {
                validator: Number.isSafeInteger,
                message: "Reserved tokens must be a safe integer",
            },
        },

        totalConsumed: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: {
                validator: Number.isSafeInteger,
                message: "Consumed tokens must be a safe integer",
            },
        },

        version: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

const Wallet = mongoose.model("Wallet", walletSchema);

export default Wallet;
