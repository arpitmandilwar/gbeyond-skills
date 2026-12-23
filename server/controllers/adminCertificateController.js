import Certificate from "../models/Certificate.js";
import AppError from "../utils/AppError.js";
import { normalizeCertificateId } from "../utils/certificateRules.js";
import { toAdminCertificate } from "../utils/certificateResponse.js";
import { parseAdminCertificateQuery, parseRevokeBody } from "../validators/certificateValidator.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/certificates?search=&status=&page=&limit=
export const listAdminCertificates = async (req, res) => {
  const { values, errors } = parseAdminCertificateQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, status, search } = values;

  const filter = {};
  if (status) filter.status = status;
  if (search) {
    // The text is escaped, so it can never act as a regular expression.
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ certificateId: pattern }, { studentName: pattern }, { courseTitle: pattern }];
  }

  const [total, issuedCount, revokedCount, certificates] = await Promise.all([
    Certificate.countDocuments(filter),
    Certificate.countDocuments({ status: "issued" }),
    Certificate.countDocuments({ status: "revoked" }),
    Certificate.find(filter)
      .sort({ issuedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    certificates: certificates.map(toAdminCertificate),
    totals: { issued: issuedCount, revoked: revokedCount },
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// POST /api/admin/certificates/:certificateId/revoke   body: { reason }
// There is no route that creates a certificate for an admin. Certificates exist only
// when a student's real, server-verified progress reached 100%.
export const revokeCertificate = async (req, res) => {
  const certificateId = normalizeCertificateId(req.params.certificateId);
  if (!certificateId) throw new AppError("This is not a valid certificate ID.", 400);

  const { reason, errors } = parseRevokeBody(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: errors.reason, errors });
  }

  // One atomic update: only a certificate that is still "issued" can be revoked.
  const revoked = await Certificate.findOneAndUpdate(
    { certificateId, status: "issued" },
    { $set: { status: "revoked", revokedAt: new Date(), revokedReason: reason, revokedBy: req.user.id } },
    { returnDocument: "after" }
  ).lean();

  if (!revoked) {
    const exists = await Certificate.exists({ certificateId });
    if (!exists) throw new AppError("Certificate not found.", 404);
    throw new AppError("This certificate has already been revoked.", 409);
  }

  return res.status(200).json({
    success: true,
    message: "The certificate has been revoked.",
    certificate: toAdminCertificate(revoked),
  });
};