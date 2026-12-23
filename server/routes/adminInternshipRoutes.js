import { Router } from "express";
import {
  createInternship,
  deleteInternship,
  getAdminInternship,
  listAdminInternships,
  updateInternship,
  updateInternshipStatus,
} from "../controllers/adminInternshipController.js";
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

router.get("/", listAdminInternships);
router.post("/", createInternship);
router.get("/:id", getAdminInternship);
router.put("/:id", updateInternship);
router.patch("/:id/status", updateInternshipStatus);
router.delete("/:id", deleteInternship);

export default router;