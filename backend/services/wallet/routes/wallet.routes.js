import express from "express"
import { checkBalance, getOrCreateWallet, reserveBalance } from "../controllers/wallet.controller.js";
import { verifySignature } from "../middleware/verifySignature.js";

const router = express.Router();

router.post("/create", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false,
}), verifySignature, getOrCreateWallet);

router.post("/check-balance", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false
}), verifySignature, checkBalance);

router.post("/reserve", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false
}), verifySignature, reserveBalance);



export default router;