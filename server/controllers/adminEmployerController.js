import Company from "../models/Company.js";
import User from "../models/User.js";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "../utils/applicationRules.js";
import { VERIFICATION_STATUSES } from "../utils/companyRules.js";

const number = (raw, fallback, max) => {
  if (raw === undefined || raw === "") return fallback;
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw.trim())) return null;
  const value = Number(raw);
  return value >= 1 && value <= max ? value : null;
};

// GET /api/admin/employers?status=pending&page=1&limit=8
// Read-only. Lets an admin see employer accounts and the verification status of their company.
// It never changes anything, and it never returns password hashes.
export const listEmployers = async (req, res) => {
  const page = number(req.query.page, 1, 100000);
  const limit = number(req.query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const status = req.query.status === undefined || req.query.status === "" ? "" : req.query.status;

  if (page === null || limit === null || (status !== "" && !VERIFICATION_STATUSES.includes(status))) {
    return res.status(400).json({ success: false, message: "Invalid query parameters." });
  }

  const filter = { role: "employer" };
  if (status) {
    const owners = await Company.find({ verificationStatus: status }).select("owner").lean();
    filter._id = { $in: owners.map((company) => company.owner) };
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("fullName email phone createdAt")
      .lean(),
  ]);

  const companies = await Company.find({ owner: { $in: users.map((user) => user._id) } })
    .select("owner companyName slug verificationStatus")
    .lean();
  const byOwner = new Map(companies.map((company) => [String(company.owner), company]));

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    employers: users.map((user) => {
      const company = byOwner.get(String(user._id));
      return {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? "",
        role: "employer",
        createdAt: user.createdAt,
        company: company
          ? { id: String(company._id), companyName: company.companyName, slug: company.slug, verificationStatus: company.verificationStatus }
          : null,
      };
    }),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};