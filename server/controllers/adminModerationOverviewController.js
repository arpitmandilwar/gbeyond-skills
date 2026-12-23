import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import { JOB_STATUSES } from "../utils/jobRules.js";

const byStatus = (rows) => {
  const counts = Object.fromEntries(JOB_STATUSES.map((name) => [name, 0]));
  for (const row of rows) if (row._id in counts) counts[row._id] = row.count;
  return counts;
};

// GET /api/admin/moderation-stats
// Real counts from the database. Drafts are private to employers, so they are not counted.
export const getModerationStats = async (req, res) => {
  const [jobRows, internshipRows, totalJobApplications, totalInternshipApplications] = await Promise.all([
    Job.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Internship.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    JobApplication.countDocuments({}),
    InternshipApplication.countDocuments({}),
  ]);
  const jobs = byStatus(jobRows);
  const internships = byStatus(internshipRows);

  return res.status(200).json({
    success: true,
    stats: {
      pendingJobs: jobs.pending,
      pendingInternships: internships.pending,
      totalJobApplications,
      totalInternshipApplications,
      approvedOpportunities: jobs.approved + internships.approved,
      rejectedOpportunities: jobs.rejected + internships.rejected,
      closedOpportunities: jobs.closed + internships.closed,
      jobs,
      internships,
    },
  });
};