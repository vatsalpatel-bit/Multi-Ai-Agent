import mongoose from "mongoose"

const purchesSchema = new mongoose.Schema({
    
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        immutable: true,
        required: true
    },
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        immutable: true,
        required: true
    },
    amount: {
        type: Number,
        required: true,
        immutable: true,
        min: 100,

        validate: {
            validator: Number.isSafeInteger,
            message: "Amount must be a safe integer",
        },
    },
    tokens: {
        type: Number,
        required: true,
        immutable: true,
        min: 1,

        validate: {
            validator: Number.isSafeInteger,
            message: "Tokens must be a safe integer",
        },
    },
    currency: {
        type: String,
        required: true,
        uppercase: true,
        enum: ["INR"],
        default: "INR",
        immutable: true,
    },
    orderId: {
        type: String,
        required: true,
        unique: true,
        immutable: true,
        trim: true,
    },
    paymentId: {
        type: String,
        unique: true,
        sparse: true
    },
    status: {
        type: String,
        enum: [
            "CREATED",
            "CAPTURED",
            "CREDITED",
        ],
        default: "CREATED",
        required: true,
    },
    processing: {
        type: Boolean,
        default: false,
        required: true,
    },
    creditedAt: {
        type: Date,
        default: null,
    },
    lockId: {
        type: String,
        default: null,
    },

    lockedUntil: {
        type: Date,
        default: null,
    },
    retryCount: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
    },

    nextRetryAt: {
        type: Date,
        default: Date.now,
    },

    lastAttemptAt: {
        type: Date,
        default: null,
    },

    lastError: {
        type: String,
        maxlength: 500,
        default: null,
    },

}, {
    timestamps: true,
});

purchesSchema.index({
    userId: 1,
    createdAt: -1,
});

purchesSchema.index(
    {
        nextRetryAt: 1,
    },
    {
        partialFilterExpression: {
            status: "CAPTURED",
        },
    }
);

purchesSchema.index(
    {
        createdAt: 1,
    },
    {
        partialFilterExpression: {
            status: "CREATED",
        },
    }
);

const Purchase = mongoose.model(
    "Purchase",
    purchesSchema
);

export default Purchase;



