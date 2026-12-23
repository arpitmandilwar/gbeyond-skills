import mongoose from "mongoose";

// A record of an administrative change. Entries are only ever added, never edited or removed by the app.
const adminActionLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      enum: ["user_status", "company_verification", "job_moderation", "internship_moderation"],
      required: true,
    },
    targetType: { type: String, enum: ["user", "company", "job", "internship"], required: true },
    target: { type: mongoose.Schema.Types.ObjectId, required: true },
    // The employer the change is about (for a job or internship: the one who posted it). Lets the
    // employer dashboard show "your listing was approved" without searching every listing.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    // A short name for the target, such as a job title, so the entry makes sense on its own.
    label: { type: String, default: "", maxlength: 200 },
    from: { type: String, default: "" },
    to: { type: String, default: "" },
    reason: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

adminActionLogSchema.index({ target: 1, createdAt: -1 });
adminActionLogSchema.index({ admin: 1, createdAt: -1 });
adminActionLogSchema.index({ owner: 1, action: 1, createdAt: -1 });

export default mongoose.model("AdminActionLog", adminActionLogSchema);