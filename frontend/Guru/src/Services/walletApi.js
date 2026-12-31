import api from "./axios.js";

export const getTokenStatusApi = async (period) => {
    const res = await api.get("/api/v1/wallet/status",
        {
            params: { days: period },
            withCredentials: true,
        }
    );
    return res.data;
};
export const tokenPercentageApi = async () => {
    const res = await api.get("/api/v1/wallet/percentage"
    );
    return res.data;
};
