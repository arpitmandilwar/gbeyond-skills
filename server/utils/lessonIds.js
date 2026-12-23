import mongoose from "mongoose";
import Course from "../models/Course.js";
import AppError from "./AppError.js";

// Lessons created before Day 14 have no ID. This gives each of them a permanent ID, once.
// The update uses the native driver so that the new IDs are written exactly as generated.

export const hasMissingLessonIds = (course) =>
  (course?.syllabus ?? []).some((section) => (section.lessons ?? []).some((lesson) => !lesson._id));

export async function addMissingLessonIds(courseId) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const raw = await Course.collection.findOne({ _id: new mongoose.Types.ObjectId(String(courseId)) });
    if (!raw || !hasMissingLessonIds(raw)) return;

    const syllabus = (raw.syllabus ?? []).map((section) => ({
      ...section,
      lessons: (section.lessons ?? []).map((lesson) =>
        lesson._id ? lesson : { _id: new mongoose.Types.ObjectId(), ...lesson }
      ),
    }));

    // If the course was edited at the same moment, the filter does not match and we try again.
    const filter = { _id: raw._id };
    if (raw.updatedAt) filter.updatedAt = raw.updatedAt;
    const result = await Course.collection.updateOne(filter, { $set: { syllabus } });
    if (result.matchedCount === 1) return;
  }
  throw new AppError("Could not prepare the course lessons. Please try again.", 500);
}

// Loads a course (as a plain object) and makes sure that all of its lessons have IDs.
export async function findCourseWithLessonIds(courseId) {
  let course = await Course.findById(courseId).lean();
  if (course && hasMissingLessonIds(course)) {
    await addMissingLessonIds(courseId);
    course = await Course.findById(courseId).lean();
  }
  return course;
}