import { Router, type IRouter } from "express";
import healthRouter from "./health";
import itemsRouter from "./items";
import packagesRouter from "./packages";
import quotesRouter from "./quotes";
import statsRouter from "./stats";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(itemsRouter);
router.use(packagesRouter);
router.use(quotesRouter);
router.use(statsRouter);
router.use(settingsRouter);

export default router;
