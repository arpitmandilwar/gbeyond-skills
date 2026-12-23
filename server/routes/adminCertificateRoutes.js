import { Router } from "express";
import { listAdminCertificates, revokeCertificate } from "../controllers/adminCertificateController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// The role is read from the database by requireAuth, never from the token.
router.use(requireAuth, requireRole("admin"));

router.get("/", listAdminCertificates);
router.post("/:certificateId/revoke", revokeCertificate);

export default router;