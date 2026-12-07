import { Router } from "express";
import { auth, rbac } from "@vidyaconnect/shared";
import * as controller from "../controllers/communication.controller.js";
import * as community from "../controllers/community.controller.js";
const router = Router();
router.use(auth, rbac(["PARENT", "TEACHER"]));
// Existing private parent-teacher chat routes.
router.get("/threads", controller.getThread);
router.get("/threads/:id/messages", controller.listMessages);
router.get("/threads/:id/unread-count", controller.getUnreadCount);
router.post("/threads/:id/messages", controller.sendMessage);
router.post("/threads/:id/read", controller.markRead);
router.get("/classes/:classId/inbox", controller.listClassInbox);
// Class Community routes.
router.get("/classes/:classId", community.getCommunityClass);
router.get("/classes/:classId/members", community.getCommunityMembers);
router.get("/classes/:classId/unread-count", community.getCommunityUnreadCount);
router.post("/classes/:classId/read", community.markCommunityRead);
router.get("/classes/:classId/messages", community.getCommunityMessages);
router.post("/classes/:classId/messages", community.sendCommunityMessage);
router.post(
  "/classes/:classId/messages/:messageId/read",
  community.markCommunityMessageRead
);
router.get(
  "/classes/:classId/messages/:messageId/readers",
  community.getCommunityMessageReaders
);
// Messages are insert-only: no PUT, PATCH or DELETE endpoints.
export default router;
