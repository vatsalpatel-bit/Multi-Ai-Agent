import redis from "../../shared/redis/redis.js";

const authMiddleware = async (req, res, next) => {
    try {
        
        const sessionId = req.cookies?.session;

        if (!sessionId) {
            return res.status(401).json({
                success: false,
                message: "Login required",
            });
        }

        const session = await redis.get(`session:${sessionId}`);
        
        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Session expired",
            });
        }

        const data = JSON.parse(session);
        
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