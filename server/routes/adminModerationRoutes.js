import { Router } from "express";
import { getApplication, listApplications } from "../controllers/adminApplicationController.js";
import { internshipModeration, jobModeration } from "../controllers/adminModerationController.js";
import { getModerationStats } from "../controllers/adminModerationOverviewController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Admin only: 401 without a login, 403 for students and employers. The role is read from the database.
// Each route carries its own gate, so this router never touches the other /api/admin routes.
// Mount it BEFORE the older /api/admin/jobs and /api/admin/internships routes: it replaces their list and
// details (with the same data plus the employer) and adds /moderation. Create, edit, status and delete stay as they were.
const gate = [
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
  requireAuth,
  requireRole("admin"),
];

router.get("/moderation-stats", ...gate, getModerationStats);

router.get("/jobs", ...gate, jobModeration.list);
router.get("/jobs/:id", ...gate, jobModeration.get);
router.patch("/jobs/:id/moderation", ...gate, jobModeration.moderate);

router.get("/internships", ...gate, internshipModeration.list);
router.get("/internships/:id", ...gate, internshipModeration.get);
router.patch("/internships/:id/moderation", ...gate, internshipModeration.moderate);

router.get("/applications", ...gate, listApplications);
router.get("/applications/:id", ...gate, getApplication);

export default router;