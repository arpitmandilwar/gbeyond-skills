import { Router } from "express";
import {
  getInternshipApplication,
  listMyInternshipApplications,
  withdrawInternshipApplication,
} from "../controllers/internshipApplicationController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Application data is personal and must never be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Every route needs a valid login (401) and the student role (403).
// The role is read from the database by requireAuth, never from the request or the token.
router.use(requireAuth, requireRole("student"));

// Declared before "/:id", so "my" is never treated as an application ID.
router.get("/my", listMyInternshipApplications);
router.get("/:id", getInternshipApplication);
router.patch("/:id/withdraw", withdrawInternshipApplication);

export default router;