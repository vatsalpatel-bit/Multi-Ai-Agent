import redis from "../../shared/redis/redis.js";

const authMiddleware = async (req, res, next) => {
    try {
        console.log("reach_2")
        const sessionId = req.cookies?.session;

        if (!sessionId) {
            return res.status(401).json({
                success: false,
                message: "Login required",
            });
        }

        const session = await redis.get(`session:${sessionId}`);
        console.log("reach_3")
        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Session expired",
            });
        }

        const data = JSON.parse(session);
        console.log("reach_4")
        if (!data?.userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid session",
            });
        }

        req.user = {
            ...data,
            type: "user",
        };
        console.log("reach_5")
        next();

    } catch (error) {
        console.error("Auth middleware error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export default authMiddleware;