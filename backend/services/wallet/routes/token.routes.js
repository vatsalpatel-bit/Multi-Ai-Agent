import express from "express"
import { getTokenStatus } from "../controllers/wallet.controller.js";

const router = express.Router();

router.get("/status", getTokenStatus);

export default router;