import { Router } from "express";
import { getCourseBySlug, listCourses } from "../controllers/courseController.js";

const router = Router();

// Public, read-only. There are deliberately no create, update or delete routes yet:
// course administration arrives in a later milestone together with admin authentication.
router.get("/", listCourses);
router.get("/:slug", getCourseBySlug);

export default router;