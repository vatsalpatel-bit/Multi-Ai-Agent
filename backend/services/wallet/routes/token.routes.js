import express from "express"
import { getTokenStatus, tokenPercentage } from "../controllers/wallet.controller.js";

const router = express.Router();

router.get("/status", getTokenStatus);
router.get("/percentage", tokenPercentage);

export default router;