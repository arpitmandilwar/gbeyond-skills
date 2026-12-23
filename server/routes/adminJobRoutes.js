import { Router } from "express";
import {
  createJob,
  deleteJob,
  getAdminJob,
  listAdminJobs,
  updateJob,
  updateJobStatus,
} from "../controllers/adminJobController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Admin responses must never be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Every route below needs a valid login (401 otherwise) AND the admin role (403 otherwise).
// The role is read from the database by requireAuth, never from the request or the token.
router.use(requireAuth, requireRole("admin"));

router.get("/", listAdminJobs);
router.post("/", createJob);
router.get("/:id", getAdminJob);
router.put("/:id", updateJob);
router.patch("/:id/status", updateJobStatus);
router.delete("/:id", deleteJob);

export default router;