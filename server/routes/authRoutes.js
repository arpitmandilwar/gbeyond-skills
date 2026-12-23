import { Router } from "express";
import { moduleStatus } from "../controllers/moduleStatusController.js";
import { login, logout, me, register } from "../controllers/authController.js";
import { registerEmployer } from "../controllers/employerController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Authentication responses must never be cached by the browser or a proxy.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", moduleStatus("Authentication"));
router.post("/register", register);
router.post("/register-employer", registerEmployer);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;