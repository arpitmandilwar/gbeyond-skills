import Company from "../models/Company.js";
import User from "../models/User.js";
import { VERIFICATION_STATUSES } from "../utils/companyRules.js";

// GET /api/admin/management-stats
// Real counts from the database. Nothing is estimated.
export const getManagementStats = async (req, res) => {
  const [totalStudents, totalEmployers, totalAccounts, inactiveAccounts, companyRows] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "employer" }),
    User.countDocuments({}),
    User.countDocuments({ isActive: false }),
    Company.aggregate([{ $group: { _id: "$verificationStatus", count: { $sum: 1 } } }]),
  ]);

  const companiesByStatus = Object.fromEntries(VERIFICATION_STATUSES.map((status) => [status, 0]));
  for (const row of companyRows) if (row._id in companiesByStatus) companiesByStatus[row._id] = row.count;

  return res.status(200).json({
    success: true,
    stats: {
      totalStudents,
      totalEmployers,
      totalCompanies: Object.values(companiesByStatus).reduce((sum, count) => sum + count, 0),
      pendingCompanies: companiesByStatus.pending,
      approvedCompanies: companiesByStatus.approved,
      rejectedCompanies: companiesByStatus.rejected,
      // Every account, admins included. Admins cannot be deactivated, so they always count as active.
      activeAccounts: totalAccounts - inactiveAccounts,
      inactiveAccounts,
    },
  });
};