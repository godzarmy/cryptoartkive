import { Router, type IRouter } from "express";
import healthRouter from "./health";
import artifactsRouter from "./artifacts";
import loansRouter from "./loans";
import configRouter from "./config";
import fundraisersRouter from "./fundraisers";
import museRouter from "./muse";
import orgsRouter from "./orgs";
import onboardingRouter from "./onboarding";
import partnerRouter from "./partner";
import documentsRouter from "./documents";

const router: IRouter = Router();

router.use(healthRouter);
router.use(configRouter);
router.use(orgsRouter);
router.use(onboardingRouter);
router.use(partnerRouter);
router.use(artifactsRouter);
router.use(loansRouter);
router.use(fundraisersRouter);
router.use(museRouter);
router.use(documentsRouter);

export default router;
