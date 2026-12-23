import { Router } from "express";
import { applyToJob } from "../controllers/applicationController.js";
import { getJobBySlug, listJobs } from "../controllers/jobController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Public job listings. Only approved, published jobs that have not expired are ever returned.
// A job can be unpublished or expire at any moment, so responses must not be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", listJobs);
// Applying needs a valid login (401) and the student role (403).
router.post("/:jobId/apply", requireAuth, requireRole("student"), applyToJob);
router.get("/:slug", getJobBySlug);

export default router;