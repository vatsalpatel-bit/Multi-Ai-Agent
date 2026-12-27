import { addMessage } from "../config/memory.js";
import { graph } from "../graph/graph.js";
import axios from "axios";
import redis from "../../../shared/redis/redis.js";
import { checkBalanceApi, consumeTokensApi, releaseTokensApi, reserveTokenApi } from "../utils/walletApi.js";
import { router } from "../graph/router.js";

export const agentApi = async (req, res) => {
    try {
        const { conversationId, prompt, agent } = req.body;
        // console.log(agent)
        if (!prompt || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Prompt is required"
            });
        }

        const userId = req.headers["x-user-id"];
        const userType = req.headers["x-user-type"];

        if (!userId || !userType) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (userType === "user" || !agent || agent === "Auto") {
            try {

                const balance = await checkBalanceApi(userId);

                if (balance?.success !== true) {
                    return res.status(503).json({
                        success: false,
                        message: "Unable to verify wallet balance",
                    });
                }

            } catch (error) {

                const status = error.response?.status;
                const data = error.response?.data;

                if (status === 402) {
                    return res.status(402).json({
                        success: false,
                        message: "Insufficient tokens",
                        remainingTokens: data?.remainingTokens,
                        requiredTokens: data?.requiredTokens,
                    });
                }

                if (status === 404) {
                    return res.status(404).json({
                        success: false,
                        message: "Wallet not found",
                    });
                }

                console.error("Wallet API error:", error.message);

                return res.status(503).json({
                    success: false,
                    message: "Wallet service unavailable",
                });
            }
        } else if (userType !== "guest") {
            return res.status(403).json({
                success: false,
                message: "Invalid user type",
            });
        }

        const { agent: selectedAgent } = await router({
            prompt: prompt.trim(),
            agent,
        });

        const reservation = await reserveTokenApi({
            userId,
            requestId,
            agent: selectedAgent,
        });

        if (!reservation?.success || reservation.duplicate) {
            return res.status(409).json({
                success: false,
                message: "Reservation unavailable or already processed",
            });
        }

        const chatServiceHeaders = {
            "x-user-id": userId,
            "x-user-type": userType
        };
        // await redis.del(`messages-${userId}`)
        let currentConversationId = conversationId;

        if (!currentConversationId) {
            const conversationRes = await axios.post(
                `${process.env.CHAT_SERVICE_URL}/api/v1/chat/c`,
                { message: prompt.trim() },
                {
                    headers: chatServiceHeaders
                }
            );

            currentConversationId = conversationRes.data._id;

        }
        // Save user message
        await axios.post(
            `${process.env.CHAT_SERVICE_URL}/api/v1/chat/m`,
            {
                conversationId: currentConversationId,
                role: "user",
                content: prompt.trim()
            },
            { headers: chatServiceHeaders }
        );

        // Generate AI response
        let result;

        try {

            result = await graph.invoke({
                conversationId: currentConversationId,
                prompt: prompt.trim(),
                userId,
                agent: selectedAgent,
            });

            // Validate AI response
            if (
                result?.success !== true ||
                !result.aiResponse.trim()
            ) {
                throw new Error(
                    result?.error || "AI_GENERATION_FAILED"
                );
            }

        } catch (error) {

            // AI generation failed
            await releaseTokensApi({
                userId,
                requestId,
            });

            return res.status(502).json({
                success: false,
                message: "AI generation failed",
            });
        }

        // AI generation successful
        const consumption = await consumeTokensApi({
            userId,
            requestId,
        });

        if (!consumption?.success) {
            throw new Error("TOKEN_CONSUMPTION_NOT_CONFIRMED");
        }
        // console.log(result)
        const response = typeof result.aiResponse === "string"
            ? result.aiResponse.trim()
            : "";
        const images = result?.searchImages
        // console.log(images)
        if (!response) {
            throw new Error("The selected agent did not produce a response");
        }

        // Save assistant message
        await axios.post(
            `${process.env.CHAT_SERVICE_URL}/api/v1/chat/m`,
            {
                conversationId: currentConversationId,
                role: "assistant",
                content: response,
                images: images?.length ? images : [],
                artifacts: result?.artifacts
            },
            { headers: chatServiceHeaders }
        );
        await addMessage({
            conversationId: currentConversationId,
            userId,
            role: "user",
            content: prompt.trim()
        });

        await addMessage({
            conversationId: currentConversationId,
            userId,
            role: "assistant",
            content: response,

        });
        // console.log(result.artifacts)
        return res.status(200).json({
            success: true,
            conversationId: currentConversationId,
            response,
            ...(images?.length > 0 && { images }),
            artifacts: result.artifacts
        });

    } catch (error) {
        console.error(
            "AGENT API ERROR:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};
