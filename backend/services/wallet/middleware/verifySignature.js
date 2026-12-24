import crypto from "node:crypto";
import redis from "../../../shared/redis/redis.js";
import { generateSignature } from "../utils/generateSignature.js";
export const verifySignature = async (req, res, next) => {
    try {
        const signature = req.get("x-signature");
        const timestamp = req.get("x-timestamp");
        const nonce = req.get("x-nonce");

        if (
            !/^[a-f0-9]{64}$/i.test(signature ?? "") ||
            !/^\d{13}$/.test(timestamp ?? "") ||
            !/^[a-f0-9-]{36}$/i.test(nonce ?? "") ||
            !Buffer.isBuffer(req.body)
        ) {
            return res.status(401).json({
                message: "Invalid request",
            });
        }

        const timeDifference = Math.abs(Date.now() - Number(timestamp));

        if (timeDifference > 60000) {
            return res.status(401).json({
                message: "Request expired",
            });
        };

        console.log(req.originalUrl);

        const expectedSignature = generateSignature(
            req.method,
            req.originalUrl,
            timestamp,
            nonce,
            req.body
        );

        const isValid = crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expectedSignature, "hex"))
        console.log("1")
        if (!isValid) {
            return res.status(401).json({
                message: "Invalid signature",
            });
        }
        console.log("2")
        const result = await redis.set(
            `wallet:nonce:${nonce}`,
            "1",
            "EX",
            125,
            "NX"
        );

        if (result !== "OK") {
            return res.status(401).json({
                success: false,
                message: "Request already processed",
            });
        }
        console.log("3")
        if (result !== "OK") {
            return res.status(401).json({
                message: "Request already processed",
            });
        }
        console.log("4")
        try {
            req.body = JSON.parse(req.body.toString("utf8"));
        } catch {
            return res.status(400).json({
                message: "Invalid JSON",
            });
        }

        next();
    } catch (error) {
        console.log("VerifySignature error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}