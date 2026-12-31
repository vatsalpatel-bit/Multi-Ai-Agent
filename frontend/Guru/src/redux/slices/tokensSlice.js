import { createSlice } from '@reduxjs/toolkit';

const tokensSlice = createSlice({
    name: 'token',
    initialState: {
        tokens: null,
    },
    reducers: {
        setTokens: (state, action) => {
            state.tokens = action.payload;
        },
    }
});

export const { setTokens } = tokensSlice.actions;
export default tokensSlice.reducer;