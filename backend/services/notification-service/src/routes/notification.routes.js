import { Router } from "express";
import * as controller from "../controllers/notification.controller.js";
import auth from "../../../shared/src/middleware/auth.js";
import { serviceAuth } from "../middleware/serviceAuth.js";

const router = Router();

// Other backend services (service key, no user token)
router.post("/events", serviceAuth, controller.receiveEvents);

// Everything below: logged-in users, own notifications only
router.use(auth);

router.get("/", controller.list);
router.get("/unread-count", controller.unreadCount);
router.patch("/read-all", controller.markAllAsRead);

router.get("/:id", controller.getOne);
router.patch("/:id/read", controller.markAsRead);
router.delete("/:id", controller.remove);

export default router;