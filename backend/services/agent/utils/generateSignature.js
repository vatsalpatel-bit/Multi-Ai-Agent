import dotenv from "dotenv"
dotenv.config();
import crypto from "node:crypto";

const secret = process.env.WALLET_API_SECRET;
console.log(secret)
if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("Invalid WALLET_API_SECRET");
};

export const generateSignature = (method, path, timestamp, nonce, body) => {

    const data = [
        method.toUpperCase(),
        path,
        timestamp,
        nonce
    ].join("/n");

    return crypto
        .createHmac("sha256", Buffer.from(secret, "hex"))
        .update(data + "/n")
        .update(body)
        .digest("hex");
};