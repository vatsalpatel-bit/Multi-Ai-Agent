import axios from "axios";
import { generateSignature } from "./generateSignature.js";


export const checkBalanceApi = async (userId) => {
    try {

        const path = "/internal/wallet/check-balance";
        const timestamp = Date.now().toString();
        const nonce = crypto.randomUUID();
        const body = JSON.stringify({ userId });


        const signature = generateSignature("POST", path, timestamp, nonce, body);

        const res = await axios.post(`${process.env.WALLET_SERVICE_URL}${path}`, body, {
            headers: {
                "Content-Type": "application/json",
                "x-signature": signature,
                "x-timestamp": timestamp,
                "x-nonce": nonce,
            },
            timeout: 5000,
        });
        return res.data;
    } catch (error) {
        console.log(`getOrCreate wallet api error:`, error.message);
        return res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}

export const reserveTokenApi = async ({ userId, requestId, agent, }) => {
    try {
        console.log("reach_5.1")
        const path = "/internal/wallet/reserve";
        const timestamp = Date.now().toString();
        const nonce = crypto.randomUUID();
        const body = JSON.stringify({
            userId,
            requestId,
            agent,
        });
        const signature = generateSignature("POST", path, timestamp, nonce, body);
        console.log("reach_5.2")
        const res = await axios.post(`${process.env.WALLET_SERVICE_URL}${path}`, body, {
            headers: {
                "Content-Type": "application/json",
                "x-signature": signature,
                "x-timestamp": timestamp,
                "x-nonce": nonce,
            },
            timeout: 5000,
        });
        return res.data;
    } catch (error) {
        console.log(`getOrCreate wallet api error:`, error.message);
        return res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}
export const releaseTokensApi = async ({ userId, requestId }) => {
    try {

        const path = "/internal/wallet/release";
        const timestamp = Date.now().toString();
        const nonce = crypto.randomUUID();
        const body = JSON.stringify({
            userId,
            requestId,
        });


        const signature = generateSignature("POST", path, timestamp, nonce, body);

        const res = await axios.post(`${process.env.WALLET_SERVICE_URL}${path}`, body, {
            headers: {
                "Content-Type": "application/json",
                "x-signature": signature,
                "x-timestamp": timestamp,
                "x-nonce": nonce,
            },
            timeout: 5000,
        });
        return res.data;
    } catch (error) {
        console.log(`getOrCreate wallet api error:`, error.message);
        return res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}
export const consumeTokensApi = async ({ userId, requestId }) => {
    try {

        const path = "/internal/wallet/consume";
        const timestamp = Date.now().toString();
        const nonce = crypto.randomUUID();
        const body = JSON.stringify({
            userId,
            requestId,
        });


        const signature = generateSignature("POST", path, timestamp, nonce, body);

        const res = await axios.post(`${process.env.WALLET_SERVICE_URL}${path}`, body, {
            headers: {
                "Content-Type": "application/json",
                "x-signature": signature,
                "x-timestamp": timestamp,
                "x-nonce": nonce,
            },
            timeout: 5000,
        });
        return res.data;
    } catch (error) {
        console.log(`getOrCreate wallet api error:`, error.message);
        return res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}



