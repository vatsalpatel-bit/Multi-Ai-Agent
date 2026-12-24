import express from "express"
import { getOrCreateWallet } from "../controllers/wallet.controller.js";
import { verifySignature } from "../middleware/verifySignature.js";

const router = express.Router();

router.post("/create", express.raw({
    type: "application/json",
    limit: "16kb",
    inflate: false,
}), verifySignature, getOrCreateWallet);

export default router;