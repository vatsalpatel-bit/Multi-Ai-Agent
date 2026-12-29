import { addMessage } from "../config/memory.js";
import { graph } from "../graph/graph.js";
import axios from "axios";
import redis from "../../../shared/redis/redis.js";
import { checkBalanceApi, consumeTokensApi, releaseTokensApi, reserveTokenApi } from "../utils/walletApi.js";
import { router } from "../graph/router.js";

export const agentApi = async (req, res) => {
    try {
       
        const {
            conversationId,
            prompt,
            agent,
            requestId,
        } = req.body ?? {};
      
        if (typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid prompt is required",
            });
        }
        if (typeof agent !== "string" || !agent.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid agent is required",
            });
        }
        if (
            typeof requestId !== "string" ||
            !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID",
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
      
        const isRegisteredUser = userType === "user";

        if (!["user", "guest"].includes(userType)) {
            return res.status(403).json({
                success: false,
                message: "Invalid user type",
            });
        }

        if (userType === "user" && agent == "Auto") {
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
        }
        
        const routerResult = await router({
            prompt: prompt.trim(),
            agent: agent.toLowerCase(),
        });
      
        if (!routerResult) {
            return res.status(500).json({
                success: false,
                message: "Internal server error"
            })
        }
        const selectedAgent =
            typeof routerResult?.agent === "string"
                ? routerResult.agent.trim()
                : "";

        const allowedAgents = [
            "chat",
            "search",
            "coding",
            "pdf",
            "ppt",
            "imageGen",
        ];

        if (!allowedAgents.includes(selectedAgent)) {
            return res.status(400).json({
                success: false,
                message: "Invalid agent",
            });
        }
      
        let reservation;

        if (isRegisteredUser) {
            try {
                reservation = await reserveTokenApi({
                    userId,
                    requestId,
                    agent: selectedAgent,
                });

                if (reservation?.duplicate) {
                    return res.status(409).json({
                        success: false,
                        message: "Request already processed",
                    });
                }

                if (reservation?.success !== true) {
                    return res.status(503).json({
                        success: false,
                        message: "Reservation unavailable",
                    });
                }

            } catch (error) {

                const status = error.response?.status;

                if (status === 402) {
                    return res.status(402).json({
                        success: false,
                        message: "Insufficient tokens",
                    });
                }

                if (status === 409) {
                    return res.status(409).json({
                        success: false,
                        message: "Request already submitted",
                    });
                }

                return res.status(503).json({
                    success: false,
                    message: "Wallet service unavailable",
                });
            }
        }
        
    
        const chatServiceHeaders = {
            "x-user-id": userId,
            "x-user-type": userType
        };

        // await redis.del(`messages-${userId}`)

        let currentConversationId = conversationId;
        let result;

        try {

            // Create conversation
            if (!currentConversationId) {

                const conversationRes = await axios.post(
                    `${process.env.CHAT_SERVICE_URL}/api/v1/chat/c`,
                    {
                        message: prompt.trim(),
                    },
                    {
                        headers: chatServiceHeaders,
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
                    content: prompt.trim(),
                },
                {
                    headers: chatServiceHeaders,
                }
            );
           
            // Generate AI response
            result = await graph.invoke({
                conversationId: currentConversationId,
                prompt: prompt.trim(),
                userId,
                agent: selectedAgent.toLowerCase(),
            });

            // Validate AI response
            if (
                result?.success !== true ||
                typeof result.aiResponse !== "string" ||
                !result.aiResponse.trim()
            ) {
                throw new Error(
                    result?.error || "AI_GENERATION_FAILED"
                );
            }

        } catch (error) {

            console.error("Generation error:", error.message);

            if (isRegisteredUser && reservation?.success) {
                try {
                    const release = await releaseTokensApi({
                        userId,
                        requestId,
                    });

                    if (release?.success !== true) {
                        throw new Error("RELEASE_NOT_CONFIRMED");
                    }

                } catch (releaseError) {
                    console.error(
                        "Token release failed:",
                        requestId,
                        releaseError.message
                    );

                    // Requires recovery through a background worker
                }
            }

            return res.status(502).json({
                success: false,
                message: "Request processing failed",
            });
        }
       
        let consumption;

        if (isRegisteredUser) {
            try {
                consumption = await consumeTokensApi({
                    userId,
                    requestId,
                });

                if (consumption?.success !== true) {
                    throw new Error("TOKEN_CONSUMPTION_NOT_CONFIRMED");
                }

            } catch (error) {
                console.error(
                    "Consumption confirmation failed:",
                    requestId,
                    error.message
                );

                return res.status(503).json({
                    success: false,
                    requestId,
                    message: "Unable to confirm token consumption.",
                });
            }
        }
      
        const response = result.aiResponse.trim();

        const images = result.searchImages;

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
       
        return res.status(200).json({
            success: true,
            conversationId: currentConversationId,
            response,
            ...(images?.length > 0 && { images }),
            artifacts: result.artifacts,

            ...(isRegisteredUser && {
                usage: {
                    tokensUsed: consumption.tokensUsed,
                    remainingTokens: consumption.remainingTokens,
                    version: consumption.version,
                },
            }),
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
