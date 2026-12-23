import { Router } from "express";
import {
  enrollInCourse,
  getEnrollment,
  listMyEnrollments,
} from "../controllers/enrollmentController.js";
import { completeLesson, getProgress } from "../controllers/progressController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Enrollment data is personal and must never be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Every route needs a valid login (401). The role is read from the database by requireAuth.
router.use(requireAuth);

// Declared before "/:id", so "my" is never treated as an enrollment ID.
router.get("/my", requireRole("student"), listMyEnrollments);
router.post("/:enrollmentId/lessons/:lessonId/complete", requireRole("student"), completeLesson);
router.get("/:enrollmentId/progress", requireRole("student", "admin"), getProgress);
router.post("/:courseId", requireRole("student"), enrollInCourse);
router.get("/:id", requireRole("student", "admin"), getEnrollment);

export default router;