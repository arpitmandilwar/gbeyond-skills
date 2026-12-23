import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/userController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Profile data must never be cached by the browser or a proxy.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Every route below needs a valid login.
router.use(requireAuth);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);

export default router;