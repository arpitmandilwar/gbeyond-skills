import { Router } from "express";
import {
  downloadCertificatePdf,
  generateCertificate,
  listMyCertificates,
  verifyCertificate,
} from "../controllers/certificateController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Certificates can be revoked at any time, so a stale copy must never be shown.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post("/generate", requireAuth, requireRole("student"), generateCertificate);
// Declared before "/:certificateId", so "my" is never treated as a certificate ID.
router.get("/my", requireAuth, requireRole("student"), listMyCertificates);
router.get("/:certificateId/pdf", requireAuth, requireRole("student", "admin"), downloadCertificatePdf);
// Public: anyone with a certificate ID can verify it. It returns only the minimum information.
router.get("/:certificateId", verifyCertificate);

export default router;