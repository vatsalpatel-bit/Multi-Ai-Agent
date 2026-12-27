import { tavily } from "../config/tavilyTool.js"

export const searchAgent = async (state) => {
    try {
        const results = await tavily.invoke({
            query: state.prompt
        });
        return {
            ...state,
            success: true,
            searchResults: results.results,
            searchImages: results.images || [],
            error: null,
        };
    } catch (error) {
        return {
            ...state,
            success: false,
            searchResults: [],
            searchImages: [],
            error:"SEARCH_GENERATE_FAILED"
        }
    }
}