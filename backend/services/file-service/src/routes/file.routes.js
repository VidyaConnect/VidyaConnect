import { Router } from "express";
import multer from "multer";
import { auth, rbac } from "@vidyaconnect/shared";
import * as controller from "../controllers/file.controller.js";

const router = Router();
const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});
const allowedUsers = [auth, rbac(["PARENT", "TEACHER"])];

router.post(
  "/upload",
  ...allowedUsers,
  (req, res, next) =>
    uploadFile.single("file")(req, res, (error) =>
      error ? controller.uploadError(error, req, res, next) : next()
    ),
  controller.upload
);
router.get("/download/:id", ...allowedUsers, controller.download);

export default router;
