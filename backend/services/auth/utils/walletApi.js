import axios from "axios";


export const getOrCreateWalletApi = async (walletServiceHeaders) => {
    try {
        const res = await axios.post(`${process.env.WALLET_SERVICE_URL}/api/v1/wallet/get/w`, {}, {
            headers: walletServiceHeaders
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