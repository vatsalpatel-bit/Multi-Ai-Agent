import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./slices/userSlice.js"
import chatReducer from "./slices/chatSlice.js"
import artifactReducer from "./slices/artifactSlice.js";
import plansReducer from "./slices/plans.js"
import tokensReducer from "./slices/tokensSlice.js"

const store = configureStore({
    reducer: {
        user: userReducer,
        chat: chatReducer,
        artifact: artifactReducer,
        plans: plansReducer,
        token: tokensReducer,
    },
    devTools: true,
});


export default store;