import { isSafeActionUrl } from "./notificationRules.js";

// What the browser receives. The recipient and the dedupe key stay on the server.
export const toNotification = (doc) => ({
  id: String(doc._id),
  title: doc.title,
  message: doc.message,
  type: doc.type,
  relatedEntityId: doc.relatedEntityId ? String(doc.relatedEntityId) : null,
  relatedEntityType: doc.relatedEntityType || "",
  actionUrl: isSafeActionUrl(doc.actionUrl) ? doc.actionUrl : "",
  isRead: Boolean(doc.isRead),
  readAt: doc.readAt ?? null,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});