import { Router, type IRouter } from "express";
import healthRouter from "./health";
import artifactsRouter from "./artifacts";
import loansRouter from "./loans";
import configRouter from "./config";
import fundraisersRouter from "./fundraisers";

const router: IRouter = Router();

router.use(healthRouter);
router.use(configRouter);
router.use(artifactsRouter);
router.use(loansRouter);
router.use(fundraisersRouter);

export default router;
