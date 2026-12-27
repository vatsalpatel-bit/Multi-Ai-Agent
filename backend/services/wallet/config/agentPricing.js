export const AGENT_PRICING = Object.freeze({
    chat: 5,
    search: 10,
    coding: 20,
    pdf: 30,
    ppt: 40,
    imageGen: 50,
});

export const getAgentPrice = (agent) => {
    if (!typeof agent === "string" ||
        !Object.hasOwn(AGENT_PRICING, agent)
    ) { throw new Error("INVALID_AGENT"); }

    const tokens = AGENT_PRICING[agent];

    if (!Number.isInteger(tokens) ||
        tokens <= 0) {
        throw new Error("INVALID_TOKEN_PRICE");
    }
    return tokens;
}

export const getMinAgentPrice = Math.min(...Object.values(AGENT_PRICING))

