import mongoose from "mongoose";

const connectDB = async () => {
    try {
        const mongoDBUrl = process.env.MONGODB_URL;
        if (!mongoDBUrl) {
            throw new Error(`mongoDBUrl is missing in environment variables`);
        }

        await mongoose.connect(mongoDBUrl, {
            maxPoolSize: 20,
            minPoolSize: 3,
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
            maxIdleTimeMS: 30000,
            autoIndex: true

        });

        console.log(`MongoDB connected ${mongoose.connection.host}`)
    } catch (error) {
        console.log(`MongoDB connection failed`, error.message);
        throw error;
    }
}

export default connectDB;