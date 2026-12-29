import mongoose from "mongoose";
import { AGENT_PRICING } from "../config/agentPricing.js";

const reservationSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        immutable: true,
    },
    requestId: {
        type: String,
        required: true,
        maxLength: 100,
        trim: true,
        immutable: true,
    },
    agent: {
        type: String,
        required: true,
        enu: Object.keys(AGENT_PRICING),
        immutable: true,
    },
    tokens: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isSafeInteger,
        immutable: true,
    },
    status: {
        type: String,
        required: true,
        enum: [
            "RESERVED",
            "CONSUMED",
            "RELEASED",
            "EXPIRED",
        ],
        default: "RESERVED",
    },
    expiresAt: {
        type: Date,
        required: true,
        immutable: true,
        default: () => new Date(Date.now() + 10 * 60 * 1000),
    },
    completedAt: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true
});

reservationSchema.index(
    {
        userId: 1,
        requestId: 1,
        completedAt: 1,
    },
    {
        unique: true,
    }
);

// Find abandoned reservations efficiently
reservationSchema.index({
    expiresAt: 1,
});


const Reservation = mongoose.model(
    "Reservation",
    reservationSchema
);

export default Reservation;

