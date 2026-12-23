import { Router } from "express";
import { listEmployers } from "../controllers/adminEmployerController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Admin only. Employers and students get 403.
router.use(requireAuth, requireRole("admin"));

router.get("/", listEmployers);

export default router;