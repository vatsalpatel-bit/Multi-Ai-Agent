import dotenv from "dotenv"
dotenv.config();

import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenRouter } from "@langchain/openrouter";
import { cloudflareLLM } from "./cloudflare.js";
const groq = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "openai/gpt-oss-20b",
});

const gemini = new ChatGoogleGenerativeAI({
    model: "gemini-pro",
});

const openrouter = new ChatOpenRouter({
    model: "deepseek/deepseek-chat",
    temperature: 0,
});

export const getAgent = (agent) => {
    switch (agent) {

        case "chat":
            return groq

        case "search":
            return groq

        case "coding":
            return groq

        default:
            return groq
    }
}
