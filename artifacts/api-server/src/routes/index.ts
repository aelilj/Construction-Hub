import { Router, type IRouter } from "express";
import healthRouter from "./health";
import itemsRouter from "./items";
import packagesRouter from "./packages";
import quotesRouter from "./quotes";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(itemsRouter);
router.use(packagesRouter);
router.use(quotesRouter);
router.use(statsRouter);

export default router;
