import dotenv from "dotenv";
dotenv.config();

import express from "express"
import connectDB from "./config/db.js";


import walletRouter from "./routes/wallet.routes.js";
import tokenRouter from "./routes/token.routes.js"

// import cors from "cors"

const app = express();
app.use("/internal/wallet", walletRouter);

app.use(express.json());

// app.use(cors({
//     origin: process.env.FRONTEND_URL,
//     credentials: true
// }))

app.use("/api/v1/wallet", tokenRouter);

const PORT = process.env.PORT;

const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`Server running on PORT:\x1b[42;30m ${PORT} \x1b[0m\nService is \x1b[46;30m Wallet \x1b[0m`);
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