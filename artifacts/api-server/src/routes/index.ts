import { Router, type IRouter } from "express";
import healthRouter from "./health";
import franchiseRouter from "./franchise";
import authRouter from "./auth";
import leaderboardRouter from "./leaderboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/franchise", franchiseRouter);
router.use("/leaderboard", leaderboardRouter);
router.use(authRouter);

export default router;
