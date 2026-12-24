import axios from "axios";
import { generateSignature } from "./generateSignature.js";


export const getOrCreateWalletApi = async (userId) => {
    try {

        const path = "/internal/wallet/create";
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



