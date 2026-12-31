import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;

if (!accountId || !apiToken) {
    throw new Error("Cloudflare credentials missing");
}

export const cloudflareLLM = new ChatOpenAI({
    model: "@cf/google/gemma-4-26b-a4b-it",

    apiKey: apiToken,

    temperature: 0.3,

    maxRetries: 2,

    timeout: 30000,

    configuration: {
        baseURL: `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`,
    },
});