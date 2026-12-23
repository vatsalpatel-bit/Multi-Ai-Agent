import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import authRouter from "./routes/user.router.js"
import connectDb from "./config/db.js";

const app = express();
app.use(express.json());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    Credential: true,
}));

app.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Hello from Auth"
    });
});
app.use("/api/v1/auth", authRouter);

const PORT = process.env.PORT;

const startServer = async () => {
    try {
        await connectDb();

        const server = app.listen(PORT, () => {
            console.log(`Server running on PORT:\x1b[42;30m ${PORT} \x1b[0m\nService is \x1b[46;30m Auth \x1b[0m`);
            //  ANSI escape codes for highlight the port and service name
        });

        const shutdown = (signal) => {
            console.log(`${signal} received. closing server...`);

            server.close(async () => {
                try {
                    const mongoose = import("mongoose");
                    await mongoose.default.disconnect();

                    process.exit(0);

                } catch (error) {
                    console.log("Shutdown error", error);
                    process.exit(1);
                }
            })
        }

        process.once("SIGTERM", () => shutdown("SIGTERM"));
        process.once("SIGINT", () => shutdown("SIGINT"));

    } catch (error) {
        console.log("Application startup failed", error);
        process.exit(1);
    }
};

startServer();