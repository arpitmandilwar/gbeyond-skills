import { Router } from "express";
import { getLearningCourse } from "../controllers/learningController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Lesson content and progress are personal and must never be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// A valid login (401) and the student or admin role (403) are needed.
// The controller then checks that a student is enrolled in the course.
router.use(requireAuth, requireRole("student", "admin"));

router.get("/:courseId", getLearningCourse);

export default router;