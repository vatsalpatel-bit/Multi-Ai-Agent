import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            immutable: true,
        },

        reservationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Reservation",
            default: null,
            immutable: true,
        },

        referenceId: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200,
            immutable: true,
        },

        type: {
            type: String,
            required: true,
            enum: [
                "CREDIT",
                "RESERVE",
                "CONSUME",
                "RELEASE",
                "REFUND",
            ],
            immutable: true,
        },

        tokens: {
            type: Number,
            required: true,
            min: 1,
            validate: Number.isSafeInteger,
            immutable: true,
        },

        balanceBefore: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isSafeInteger,
            immutable: true,
        },

        balanceAfter: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isSafeInteger,
            immutable: true,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 300,
            immutable: true,
        },

        createdAt: {
            type: Date,
            default: Date.now,
            immutable: true,
        },
    },
    {
        versionKey: false,
    }
);

// Prevent duplicate transaction operations
transactionSchema.index(
    {
        userId: 1,
        referenceId: 1,
        type: 1,
    },
    {
        unique: true,
    }
);

// Prevent duplicate payment credits across users
transactionSchema.index(
    {
        referenceId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            type: "CREDIT",
        },
    }
);

// Fetch transaction history
transactionSchema.index({
    userId: 1,
    createdAt: -1,
});

// Calculate token usage history
transactionSchema.index({
    userId: 1,
    type: 1,
    createdAt: -1,
});

const Transaction = mongoose.model(
    "Transaction",
    transactionSchema
);

export default Transaction;