import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    firebaseUid: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    name: {
        type: String,
    },
    email: {
        type: String,
        required: true,
        index: true,
    },
    avatar: {
        type: String,
    },
    walletCreated: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true
});

const User = new mongoose.model("User", userSchema);
export default User;