import Notification from "../models/Notification.js";
import NotificationPreference from "../models/NotificationPreference.js";
import { isEmailConfigured } from "../services/emailService.js";
import AppError from "../utils/AppError.js";
import { toNotification } from "../utils/notificationResponse.js";
import { isValidId, parseNotificationQuery, parsePreferencesBody } from "../validators/notificationValidator.js";

// Every query below starts from { recipient: req.user.id }, which comes from the verified login.
// A notification id from the URL can only ever match the logged-in user's own notifications,
// and somebody else's answers exactly like one that does not exist (404).

const requireValidId = (value) => {
  if (!isValidId(value)) throw new AppError("Invalid notification ID.", 400);
};
const notFound = () => new AppError("Notification not found.", 404);
const noStore = (res) => res.set("Cache-Control", "no-store");
const unreadFor = (userId) => Notification.countDocuments({ recipient: userId, isRead: false });

// GET /api/notifications?page=&limit=&unread=true|false
export const listNotifications = async (req, res) => {
  noStore(res);
  const { values, errors } = parseNotificationQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, unread } = values;

  const filter = { recipient: req.user.id };
  if (unread === "true") filter.isRead = false;
  if (unread === "false") filter.isRead = true;

  const [total, items, unreadCount] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    unreadFor(req.user.id),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    notifications: items.map(toNotification),
    unreadCount,
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/notifications/unread-count
export const getUnreadCount = async (req, res) => {
  noStore(res);
  return res.status(200).json({ success: true, unreadCount: await unreadFor(req.user.id) });
};

// PATCH /api/notifications/:id/read  (marking an already read notification again is fine)
export const markRead = async (req, res) => {
  noStore(res);
  requireValidId(req.params.id);
  const mine = { _id: req.params.id, recipient: req.user.id };

  let doc = await Notification.findOneAndUpdate(
    { ...mine, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  ).lean();
  if (!doc) {
    doc = await Notification.findOne(mine).lean();
    if (!doc) throw notFound();
  }
  return res.status(200).json({ success: true, notification: toNotification(doc), unreadCount: await unreadFor(req.user.id) });
};

// PATCH /api/notifications/read-all
export const markAllRead = async (req, res) => {
  noStore(res);
  const result = await Notification.updateMany(
    { recipient: req.user.id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return res.status(200).json({ success: true, updated: result?.modifiedCount ?? 0, unreadCount: await unreadFor(req.user.id) });
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  noStore(res);
  requireValidId(req.params.id);
  const result = await Notification.deleteOne({ _id: req.params.id, recipient: req.user.id });
  if (!result || result.deletedCount === 0) throw notFound();
  return res.status(200).json({ success: true, message: "Notification deleted.", unreadCount: await unreadFor(req.user.id) });
};

// GET /api/notifications/preferences
// emailAvailable only says whether the server can send email at all. No SMTP value is ever returned.
export const getPreferences = async (req, res) => {
  noStore(res);
  const row = await NotificationPreference.findOne({ user: req.user.id }).lean();
  return res.status(200).json({
    success: true,
    preferences: { emailNotifications: !row || row.emailNotifications !== false },
    emailAvailable: isEmailConfigured(),
  });
};

// PATCH /api/notifications/preferences   body: { emailNotifications: true|false }
export const updatePreferences = async (req, res) => {
  noStore(res);
  const { values, errors } = parsePreferencesBody(req.body);
  if (!values) {
    return res.status(400).json({ success: false, message: errors.form || errors.emailNotifications, errors });
  }
  const row = await NotificationPreference.findOneAndUpdate(
    { user: req.user.id },
    { $set: { emailNotifications: values.emailNotifications } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();
  return res.status(200).json({
    success: true,
    message: row.emailNotifications ? "Email notifications are on." : "Email notifications are off. You will still see notifications in the app.",
    preferences: { emailNotifications: row.emailNotifications !== false },
    emailAvailable: isEmailConfigured(),
  });
};