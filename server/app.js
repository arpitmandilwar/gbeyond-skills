import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import config from "./config/env.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import adminCourseRoutes from "./routes/adminCourseRoutes.js";
import enrollmentRoutes from "./routes/enrollmentRoutes.js";
import learningRoutes from "./routes/learningRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import internshipRoutes from "./routes/internshipRoutes.js";
import employerRoutes from "./routes/employerRoutes.js";
import adminEmployerRoutes from "./routes/adminEmployerRoutes.js";
import adminManagementRoutes from "./routes/adminManagementRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import adminCertificateRoutes from "./routes/adminCertificateRoutes.js";
import adminJobRoutes from "./routes/adminJobRoutes.js";
import adminModerationRoutes from "./routes/adminModerationRoutes.js";
import adminInternshipRoutes from "./routes/adminInternshipRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import internshipApplicationRoutes from "./routes/internshipApplicationRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");

// Explicit origin(s) with credentials enabled, so the browser may send the login cookie.
app.use(cors({ origin: config.clientOrigins, credentials: true }));

// Morgan logs only the method, URL and status. It never logs request bodies or cookies.
if (config.nodeEnv === "development") {
  app.use(morgan("dev"));
}

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/admin/courses", adminCourseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/employer", employerRoutes);
app.use("/api/admin/employers", adminEmployerRoutes);
app.use("/api/admin", adminManagementRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/internship-applications", internshipApplicationRoutes); 
app.use("/api/certificates", certificateRoutes);
app.use("/api/admin/certificates", adminCertificateRoutes);
app.use("/api/admin/jobs", adminJobRoutes);
app.use("/api/admin", adminModerationRoutes);
app.use("/api/admin/internships", adminInternshipRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;