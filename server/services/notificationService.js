import Internship from "../models/Internship.js";
import Job from "../models/Job.js";
import Notification from "../models/Notification.js";
import NotificationPreference from "../models/NotificationPreference.js";
import User from "../models/User.js";
import { renderEmail } from "../utils/emailTemplates.js";
import { EMAIL_TYPES, MESSAGE_MAX, TITLE_MAX, clip, isSafeActionUrl } from "../utils/notificationRules.js";
import { isEmailEnabled, queueEmail } from "./emailService.js";

// Notifications come only from trusted backend events (a controller that has already checked who may do what).
// Nothing here ever reads a recipient from a request. Every function is best effort: it never throws,
// so a notification or email problem can never block an application, a status change or a moderation action.

const ACTION_LABELS = {
  application_under_review: "View my applications",
  application_shortlisted: "View my applications",
  application_rejected: "View my applications",
  new_application: "View applications",
  company_approved: "Open company profile",
  company_rejected: "Open company profile",
  listing_approved: "View my listings",
  listing_rejected: "View my listings",
  certificate_issued: "View my certificates",
};

const id = (value) => (value === undefined || value === null ? "" : String(value));
const stamp = (value) => {
  const time = new Date(value ?? 0).getTime();
  return Number.isFinite(time) ? time : 0;
};

// Sends the email for a notification that was just created. Skipped unless email is on, the type is an email
// type, the person is active, and they have not turned email off.
async function emailFor(recipient, notification) {
  if (!isEmailEnabled() || !EMAIL_TYPES.has(notification.type)) return;
  if (!recipient || recipient.isActive === false || !recipient.email) return;
  const preference = await NotificationPreference.findOne({ user: recipient._id }).lean();
  if (preference && preference.emailNotifications === false) return;

  const { subject, html, text } = renderEmail({
    title: notification.title,
    message: notification.message,
    actionPath: notification.actionUrl,
    actionLabel: ACTION_LABELS[notification.type],
  });
  queueEmail({ to: recipient.email, subject, html, text });
}

/**
 * Creates one in-app notification and, when it is new, the matching email.
 * Returns the notification, or null when it was a duplicate, the recipient does not exist or something failed.
 */
export async function createNotification({
  recipientId,
  requireRole = null,
  title,
  message,
  type,
  relatedEntityId = null,
  relatedEntityType = "",
  actionUrl = "",
  dedupeKey,
}) {
  try {
    if (!recipientId || !dedupeKey) return null;
    const recipient = await User.findById(id(recipientId)).select("fullName email role isActive").lean();
    if (!recipient) return null;
    if (requireRole && recipient.role !== requireRole) return null;

    let notification;
    try {
      notification = await Notification.create({
        recipient: recipient._id,
        title: clip(title, TITLE_MAX),
        message: clip(message, MESSAGE_MAX),
        type,
        relatedEntityId: relatedEntityId || null,
        relatedEntityType,
        actionUrl: isSafeActionUrl(actionUrl) ? actionUrl : "",
        dedupeKey: String(dedupeKey),
      });
    } catch (error) {
      // The same event again (a retry or a double click): no second notification and no second email.
      if (error?.code === 11000) return null;
      throw error;
    }

    try {
      await emailFor(recipient, notification);
    } catch (error) {
      console.error("Could not prepare the notification email:", error?.message ?? "unknown error");
    }
    return notification;
  } catch (error) {
    console.error("Could not create a notification:", error?.message ?? "unknown error");
    return null;
  }
}

// ---------- student ----------

const KIND_PATHS = { job: "/my-applications", internship: "/my-applications" };

// A student applied. The student gets a confirmation; the employer who owns the listing is told.
// The listing is loaded here (by id) because the apply code does not select its owner.
export async function notifyApplicationSubmitted({ kind, application, listingId, studentId }) {
  try {
    const Model = kind === "internship" ? Internship : Job;
    const listing = await Model.findById(id(listingId)).select("title createdBy").lean();
    const applicationId = id(application?._id);
    const title = listing?.title ?? "this opportunity";
    const noun = kind === "internship" ? "internship" : "job";

    await createNotification({
      recipientId: studentId,
      type: "application_submitted",
      title: "Application submitted",
      message: `Your application for "${title}" was submitted. The employer will review it.`,
      relatedEntityId: application?._id,
      relatedEntityType: "application",
      actionUrl: KIND_PATHS[kind] ?? "/my-applications",
      dedupeKey: `application:${kind}:${applicationId}`,
    });

    if (listing?.createdBy) {
      // No student name, email, phone or cover letter: the employer opens the application inside the app.
      await createNotification({
        recipientId: listing.createdBy,
        requireRole: "employer",
        type: "new_application",
        title: "New application received",
        message: `A student applied for your ${noun} "${title}".`,
        relatedEntityId: application?._id,
        relatedEntityType: "application",
        actionUrl: "/employer/applications",
        dedupeKey: `new-application:${kind}:${applicationId}`,
      });
    }
  } catch (error) {
    console.error("Could not create the application notifications:", error?.message ?? "unknown error");
  }
}

const STATUS_COPY = {
  under_review: ["application_under_review", "Application under review", "is now under review"],
  shortlisted: ["application_shortlisted", "You have been shortlisted", "was shortlisted"],
  rejected: ["application_rejected", "Application update", "was not selected this time"],
};

// An employer moved an application to a new status. Only under_review, shortlisted and rejected are announced.
export async function notifyApplicationStatus({ kind, application, status, listingTitle }) {
  const copy = STATUS_COPY[status];
  if (!copy || !application?.student) return null;
  const [type, title, phrase] = copy;
  return createNotification({
    recipientId: application.student,
    type,
    title,
    message: `Your application for "${listingTitle ?? "this opportunity"}" ${phrase}.`,
    relatedEntityId: application._id,
    relatedEntityType: "application",
    actionUrl: KIND_PATHS[kind] ?? "/my-applications",
    dedupeKey: `application-status:${kind}:${id(application._id)}:${status}:${stamp(application.updatedAt)}`,
  });
}

export const notifyCourseCompleted = ({ studentId, enrollmentId, courseId, courseTitle }) =>
  createNotification({
    recipientId: studentId,
    type: "course_completed",
    title: "Course completed",
    message: `Congratulations! You completed "${courseTitle ?? "your course"}".`,
    relatedEntityId: courseId,
    relatedEntityType: "course",
    actionUrl: "/my-learning",
    dedupeKey: `course-completed:${id(enrollmentId)}`,
  });

export const notifyCertificateIssued = ({ studentId, certificate, courseTitle }) =>
  createNotification({
    recipientId: studentId,
    type: "certificate_issued",
    title: "Certificate issued",
    message: `Your certificate for "${courseTitle ?? certificate?.courseTitle ?? "your course"}" is ready.`,
    relatedEntityId: certificate?._id,
    relatedEntityType: "certificate",
    actionUrl: "/my-certificates",
    dedupeKey: `certificate:${id(certificate?._id)}`,
  });

// ---------- admin ----------

// Every active admin gets the notification (the existing admin role decides who that is).
export async function notifyAdmins({ title, message, type, relatedEntityId, relatedEntityType, actionUrl, dedupeKey }) {
  try {
    const admins = await User.find({ role: "admin", isActive: { $ne: false } }).select("_id").lean();
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          recipientId: admin._id,
          requireRole: "admin",
          type,
          title,
          message,
          relatedEntityId,
          relatedEntityType,
          actionUrl,
          dedupeKey,
        })
      )
    );
  } catch (error) {
    console.error("Could not notify the admins:", error?.message ?? "unknown error");
  }
}

export const notifyCompanyRequest = (company) =>
  notifyAdmins({
    type: "company_verification_request",
    title: "New company awaiting verification",
    message: `${clip(company?.companyName, 100) || "A new company"} registered and is waiting for verification.`,
    relatedEntityId: company?._id,
    relatedEntityType: "company",
    actionUrl: "/admin/companies",
    dedupeKey: `company-request:${id(company?._id)}`,
  });

// kind is "job" or "internship". Call it when a listing moves into "pending".
export const notifyListingRequest = (kind, listing) =>
  notifyAdmins({
    type: "listing_approval_request",
    title: kind === "internship" ? "New internship awaiting approval" : "New job awaiting approval",
    message: `"${clip(listing?.title, 120)}" by ${clip(listing?.companyName, 100) || "an employer"} needs approval.`,
    relatedEntityId: listing?._id,
    relatedEntityType: kind,
    actionUrl: `/admin/moderation/${kind === "internship" ? "internships" : "jobs"}/${id(listing?._id)}`,
    dedupeKey: `listing-request:${kind}:${id(listing?._id)}:${stamp(listing?.updatedAt)}`,
  });

// ---------- employer (driven by the admin action log) ----------

const LISTING_ACTIONS = { job_moderation: "job", internship_moderation: "internship" };

// Called with the saved admin action log row. Company and listing decisions tell their owner.
export async function notifyFromAdminAction(entry) {
  try {
    if (!entry || !entry.owner || !entry.target) return null;
    const logId = id(entry._id);
    if (!logId) return null;
    const reason = clip(entry.reason, 300);
    const because = reason ? ` Reason: ${reason}` : "";

    if (entry.action === "company_verification") {
      if (entry.to !== "approved" && entry.to !== "rejected") return null;
      const approved = entry.to === "approved";
      return createNotification({
        recipientId: entry.owner,
        requireRole: "employer",
        type: approved ? "company_approved" : "company_rejected",
        title: approved ? "Your company was approved" : "Your company was not approved",
        message: approved
          ? "Your company is verified. You can now post jobs and internships."
          : `Your company verification was rejected.${because}`,
        relatedEntityId: entry.target,
        relatedEntityType: "company",
        actionUrl: "/employer/company-profile",
        dedupeKey: `admin-action:${logId}`,
      });
    }

    const kind = LISTING_ACTIONS[entry.action];
    if (kind) {
      if (entry.to !== "approved" && entry.to !== "rejected") return null;
      const approved = entry.to === "approved";
      const label = clip(entry.label, 120) || `your ${kind}`;
      return createNotification({
        recipientId: entry.owner,
        requireRole: "employer",
        type: approved ? "listing_approved" : "listing_rejected",
        title: approved ? `Your ${kind} was approved` : `Your ${kind} was not approved`,
        message: approved
          ? `"${label}" is approved and now visible to students.`
          : `"${label}" was rejected.${because}`,
        relatedEntityId: entry.target,
        relatedEntityType: kind,
        actionUrl: kind === "internship" ? "/employer/internships" : "/employer/jobs",
        dedupeKey: `admin-action:${logId}`,
      });
    }
    return null;
  } catch (error) {
    console.error("Could not create the admin decision notification:", error?.message ?? "unknown error");
    return null;
  }
}