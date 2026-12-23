import mongoose from "mongoose";
import {
  DEDUPE_MAX,
  ENTITY_TYPES,
  MESSAGE_MAX,
  NOTIFICATION_TYPES,
  TITLE_MAX,
  URL_MAX,
  isSafeActionUrl,
} from "../utils/notificationRules.js";

const notificationSchema = new mongoose.Schema(
  {
    // Always set by the server from a trusted event, never from a request.
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX },
    message: { type: String, required: true, trim: true, maxlength: MESSAGE_MAX },
    type: { type: String, required: true, enum: NOTIFICATION_TYPES },
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    relatedEntityType: { type: String, enum: [...ENTITY_TYPES, ""], default: "" },
    // An internal path such as /my-applications. Empty means "no link".
    actionUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: URL_MAX,
      validate: {
        validator: (value) => value === "" || isSafeActionUrl(value),
        message: "The link must be a path inside this app.",
      },
    },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    // One value per event (for example "application:<id>"). With the recipient it is unique,
    // so a repeated request or a retry can never create the same notification twice.
    dedupeKey: { type: String, required: true, trim: true, maxlength: DEDUPE_MAX },
  },
  { timestamps: true }
);

// The list (newest first) and the unread count.
notificationSchema.index({ recipient: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });
// No duplicate notification for the same event and person.
notificationSchema.index({ recipient: 1, dedupeKey: 1 }, { unique: true });

export default mongoose.model("Notification", notificationSchema);