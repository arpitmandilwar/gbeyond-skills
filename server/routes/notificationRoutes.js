import { Router } from "express";
import {
  deleteNotification,
  getPreferences,
  getUnreadCount,
  listNotifications,
  markAllRead,
  markRead,
  updatePreferences,
} from "../controllers/notificationController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Any logged-in user (student, employer or admin). There is no role gate: everyone only ever reaches
// their own notifications. The fixed paths come before /:id so "read-all" is never read as an id.
router.use(requireAuth);

router.get("/", listNotifications);
router.get("/unread-count", getUnreadCount);
router.get("/preferences", getPreferences);
router.patch("/preferences", updatePreferences);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);
router.delete("/:id", deleteNotification);

export default router;