import { Router } from "express";
import { applyToInternship } from "../controllers/internshipApplicationController.js";
import { getInternshipBySlug, listInternships } from "../controllers/internshipController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Public internship listings. Only approved, published internships that have not expired are ever
// returned. A listing can be unpublished or expire at any moment, so responses must not be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", listInternships);
// Applying needs a valid login (401) and the student role (403).
router.post("/:internshipId/apply", requireAuth, requireRole("student"), applyToInternship);
router.get("/:slug", getInternshipBySlug);

export default router;