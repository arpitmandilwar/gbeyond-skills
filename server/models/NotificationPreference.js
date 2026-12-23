import mongoose from "mongoose";

// One row per user who has changed a setting. No row means the defaults: email on.
// In-app notifications are always kept, so there is no switch for them.
const preferenceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    emailNotifications: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("NotificationPreference", preferenceSchema);