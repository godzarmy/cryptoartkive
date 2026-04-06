import { Router, type IRouter } from "express";
import healthRouter from "./health";
import artifactsRouter from "./artifacts";
import loansRouter from "./loans";
import configRouter from "./config";
import fundraisersRouter from "./fundraisers";
import museRouter from "./muse";
import orgsRouter from "./orgs";
import onboardingRouter from "./onboarding";

const router: IRouter = Router();

router.use(healthRouter);
router.use(configRouter);
router.use(orgsRouter);
router.use(onboardingRouter);
router.use(artifactsRouter);
router.use(loansRouter);
router.use(fundraisersRouter);
router.use(museRouter);

export default router;
