import express from "express";
import { auth, rbac } from "@vidyaconnect/shared";
import { schoolAnnouncementReach } from "../controllers/report.controller.js";

const router = express.Router();

router.get("/school-summary", auth, rbac(["SCHOOL_ADMIN"]), schoolAnnouncementReach);

export default router;
