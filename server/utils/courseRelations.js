import mongoose from "mongoose";

// Learning records that point at a course. None exist yet (enrolment and progress come in
// later milestones). When such a model is added, list it here and deleting a course that
// still has records will be refused instead of silently removing students' data.
// The model must be imported when the server starts so that it is registered with Mongoose.
const RELATED_MODELS = [
  { model: "Enrollment", field: "course" },
  { model: "CourseProgress", field: "course" },
];

export async function countRelatedRecords(courseId) {
  let total = 0;
  for (const { model, field } of RELATED_MODELS) {
    const registered = mongoose.models[model];
    if (registered) total += await registered.countDocuments({ [field]: courseId });
  }
  return total;
}