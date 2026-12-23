import { Router } from "express";
import {
  createCourse,
  deleteCourse,
  getAdminCourse,
  listAdminCourses,
  setCoursePublished,
  updateCourse,
} from "../controllers/adminCourseController.js";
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

router.get("/", listAdminCourses);
router.post("/", createCourse);
router.get("/:id", getAdminCourse);
router.put("/:id", updateCourse);
router.patch("/:id/publish", setCoursePublished);
router.delete("/:id", deleteCourse);

export default router;