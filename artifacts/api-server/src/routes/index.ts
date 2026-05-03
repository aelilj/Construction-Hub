import { Router, type IRouter } from "express";
import healthRouter from "./health";
import itemsRouter from "./items";
import packagesRouter from "./packages";
import quotesRouter from "./quotes";
import statsRouter from "./stats";
import settingsRouter from "./settings";
import userProfileRouter from "./userProfile";
import publicRouter from "./public";
import projectsRouter from "./projects";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(itemsRouter);
router.use(packagesRouter);
router.use(quotesRouter);
router.use(statsRouter);
router.use(settingsRouter);
router.use(userProfileRouter);
router.use(projectsRouter);

export default router;
