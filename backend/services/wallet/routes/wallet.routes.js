import express from "express"
import { getOrCreateWallet } from "../controllers/wallet.controller.js";

const router = express.Router();

router.post("/get/w", getOrCreateWallet);

export default router;