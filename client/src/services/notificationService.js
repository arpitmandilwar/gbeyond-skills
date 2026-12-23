import api from "./api.js";

// Notifications are created only by the server. The browser can read, mark and delete its own.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined));

export async function listNotifications(params = {}, signal) {
  const { data } = await api.get("/notifications", { params: clean(params), signal });
  return data;
}

export async function getUnreadCount(signal) {
  const { data } = await api.get("/notifications/unread-count", { signal });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${encodeURIComponent(id)}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch("/notifications/read-all");
  return data;
}

export async function deleteNotification(id) {
  const { data } = await api.delete(`/notifications/${encodeURIComponent(id)}`);
  return data;
}

export async function getNotificationPreferences(signal) {
  const { data } = await api.get("/notifications/preferences", { signal });
  return data;
}

export async function updateNotificationPreferences(emailNotifications) {
  const { data } = await api.patch("/notifications/preferences", { emailNotifications });
  return data;
}