import { Router } from "express";
import { getCompany, listCompanies, updateCompanyVerification } from "../controllers/adminCompanyController.js";
import { getManagementStats } from "../controllers/adminOverviewController.js";
import { getUser, listUsers, updateUserStatus } from "../controllers/adminUserController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Admin only: 401 without a login, 403 for students and employers. The role is read from the database.
// The gate is set per path so this router never touches the other /api/admin routes.
const gate = [
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
  requireAuth,
  requireRole("admin"),
];
router.use("/users", ...gate);
router.use("/companies", ...gate);
router.use("/management-stats", ...gate);

router.get("/management-stats", getManagementStats);

router.get("/users", listUsers);
router.get("/users/:id", getUser);
router.patch("/users/:id/status", updateUserStatus);

router.get("/companies", listCompanies);
router.get("/companies/:id", getCompany);
router.patch("/companies/:id/verification", updateCompanyVerification);

export default router;