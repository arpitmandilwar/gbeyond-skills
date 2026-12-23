import { Router } from "express";
import { getCompany, getEmployerDashboard, updateCompany } from "../controllers/employerController.js";
import {
  getEmployerApplication,
  listApplicationOpportunities,
  listEmployerApplications,
  updateEmployerApplicationStatus,
} from "../controllers/employerApplicationController.js";
import { internshipHandlers, jobHandlers } from "../controllers/employerListingController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Employer data is personal and must never be cached.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Every route needs a valid login (401) and the employer role (403). The role is read from the
// database by requireAuth, so students and admins are refused here.
router.use(requireAuth, requireRole("employer"));

router.get("/dashboard", getEmployerDashboard);
router.get("/company", getCompany);
router.patch("/company", updateCompany);

// Jobs and internships. Every handler only reaches listings created by the logged-in employer.
router.post("/jobs", jobHandlers.create);
router.get("/jobs", jobHandlers.list);
router.get("/jobs/:id", jobHandlers.get);
router.put("/jobs/:id", jobHandlers.update);
router.patch("/jobs/:id/close", jobHandlers.close);

router.post("/internships", internshipHandlers.create);
router.get("/internships", internshipHandlers.list);
router.get("/internships/:id", internshipHandlers.get);
router.put("/internships/:id", internshipHandlers.update);
router.patch("/internships/:id/close", internshipHandlers.close);

// Applications for the employer's own jobs and internships (type=job|internship).
// "opportunities" must stay above "/:id" so it is not read as an id.
router.get("/applications", listEmployerApplications);
router.get("/applications/opportunities", listApplicationOpportunities);
router.get("/applications/:id", getEmployerApplication);
router.patch("/applications/:id/status", updateEmployerApplicationStatus);

export default router;