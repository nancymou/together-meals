import { Router, type IRouter } from "express";
import healthRouter from "./health";
import donationsRouter from "./donations";
import nurseRouter from "./nurse";
import cafeteriaRouter from "./cafeteria";
import ledgerRouter from "./ledger";
import caregiverRouter from "./caregiver";
import hospitalsRouter from "./hospitals";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hospitalsRouter);
router.use(donationsRouter);
router.use(nurseRouter);
router.use(cafeteriaRouter);
router.use(ledgerRouter);
router.use(caregiverRouter);

export default router;
