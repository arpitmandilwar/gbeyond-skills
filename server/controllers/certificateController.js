import Certificate from "../models/Certificate.js";
import Enrollment from "../models/Enrollment.js";
import AppError from "../utils/AppError.js";
import { normalizeCertificateId } from "../utils/certificateRules.js";
import { toCertificate, toPublicVerification, verificationUrlFor } from "../utils/certificateResponse.js";
import { findCourseWithLessonIds } from "../utils/lessonIds.js";
import { buildCertificatePdf } from "../utils/pdfCertificate.js";
import { computeProgress, lessonIdsOf } from "../utils/progress.js";
import { parseGenerateBody } from "../validators/certificateValidator.js";
import { notifyCertificateIssued } from "../services/notificationService.js";

const invalidIdError = () => new AppError("This is not a valid certificate ID.", 400);
const notFoundError = () => new AppError("Certificate not found.", 404);

// POST /api/certificates/generate   body: { courseId }
// The student is always the logged-in user. The body is never allowed to name a student,
// and it cannot carry a progress value: completion is calculated here from the real lessons.
export const generateCertificate = async (req, res) => {
  const { courseId, errors } = parseGenerateBody(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid request.", errors });
  }

  const studentId = req.user.id;

  // 1. The enrollment must exist and belong to this student (the filter uses req.user.id only).
  const enrollment = await Enrollment.findOne({ student: studentId, course: courseId }).lean();
  if (!enrollment) throw new AppError("You are not enrolled in this course.", 403);
  if (enrollment.status === "cancelled") throw new AppError("This enrollment has been cancelled.", 409);

  // 2. Already issued? Then return it. A revoked certificate is returned as revoked, never re-issued.
  const existing = await Certificate.findOne({ student: studentId, course: courseId }).lean();
  if (existing) {
    return res.status(200).json({
      success: true,
      created: false,
      message:
        existing.status === "revoked"
          ? "A certificate for this course was issued earlier and has been revoked."
          : "You already have a certificate for this course.",
      certificate: toCertificate(existing),
    });
  }

  // 3. The course must still exist.
  const course = await findCourseWithLessonIds(courseId);
  if (!course) throw new AppError("Course not found.", 404);

  // 4. Completion is calculated on the server from the lessons that exist now.
  const progress = computeProgress(enrollment.completedLessons, lessonIdsOf(course));
  if (!progress.isComplete) {
    throw new AppError(
      progress.totalLessons === 0
        ? "This course has no lessons yet, so a certificate cannot be issued."
        : `Complete all lessons to earn your certificate. You have finished ${progress.completedLessons} of ${progress.totalLessons}.`,
      409
    );
  }

  // 5. Issue it. The unique indexes make a double click, or two requests at once, safe.
  let certificate = null;
  for (let attempt = 0; attempt < 5 && !certificate; attempt += 1) {
    try {
      certificate = await Certificate.create({
        student: studentId,
        course: course._id,
        studentName: req.user.fullName,
        courseTitle: course.title,
        completionPercentage: progress.percent,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Same student and course: another request issued it first. Return that one.
      const raced = await Certificate.findOne({ student: studentId, course: courseId }).lean();
      if (raced) {
        return res.status(200).json({
          success: true,
          created: false,
          message: "You already have a certificate for this course.",
          certificate: toCertificate(raced),
        });
      }
      // Otherwise the random ID collided (practically impossible): try again with a new one.
    }
  }
  if (!certificate) throw new AppError("Could not issue the certificate. Please try again.", 500);
  
  // Only reached when this request really created the certificate (the "already issued" paths returned above).
  await notifyCertificateIssued({ studentId, certificate, courseTitle: course.title });

  return res.status(201).json({
    success: true,
    created: true,
    message: "Your certificate has been issued.",
    certificate: toCertificate(certificate),
  });
};

// GET /api/certificates/my
export const listMyCertificates = async (req, res) => {
  const certificates = await Certificate.find({ student: req.user.id })
    .sort({ issuedAt: -1, _id: -1 })
    .limit(500)
    .lean();
  return res.status(200).json({ success: true, certificates: certificates.map(toCertificate) });
};

// GET /api/certificates/:certificateId   (public)
export const verifyCertificate = async (req, res) => {
  const certificateId = normalizeCertificateId(req.params.certificateId);
  if (!certificateId) throw invalidIdError();

  const certificate = await Certificate.findOne({ certificateId }).lean();
  if (!certificate) throw notFoundError();

  return res.status(200).json({ success: true, certificate: toPublicVerification(certificate) });
};

// GET /api/certificates/:certificateId/pdf   (the owner or an admin)
export const downloadCertificatePdf = async (req, res) => {
  const certificateId = normalizeCertificateId(req.params.certificateId);
  if (!certificateId) throw invalidIdError();

  const certificate = await Certificate.findOne({ certificateId }).lean();
  // Another student's certificate is answered exactly like one that does not exist.
  if (!certificate || (req.user.role !== "admin" && String(certificate.student) !== String(req.user.id))) {
    throw notFoundError();
  }
  if (certificate.status === "revoked") {
    throw new AppError("This certificate has been revoked and cannot be downloaded.", 409);
  }

  const pdf = buildCertificatePdf({
    certificateId: certificate.certificateId,
    studentName: certificate.studentName,
    courseTitle: certificate.courseTitle,
    issuedAt: certificate.issuedAt,
    verificationUrl: verificationUrlFor(certificate.certificateId),
  });

  res.set({
    "Content-Type": "application/pdf",
    "Content-Length": String(pdf.length),
    "Content-Disposition": `attachment; filename="GBeyond-Skills-Certificate-${certificate.certificateId}.pdf"`,
    "X-Content-Type-Options": "nosniff",
  });
  return res.status(200).send(pdf);
};