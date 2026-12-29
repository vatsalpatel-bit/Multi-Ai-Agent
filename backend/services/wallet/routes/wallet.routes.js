import express from "express"
import { checkBalance, consumeBalance, getOrCreateWallet, getTokenStatus, releaseBalance, reserveBalance } from "../controllers/wallet.controller.js";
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

router.post("/release", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false
}), verifySignature, releaseBalance);

router.post("/consume", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false
}), verifySignature, consumeBalance);


router.get("/status", getTokenStatus);

export default router;