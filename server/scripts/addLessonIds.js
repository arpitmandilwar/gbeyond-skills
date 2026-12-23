import { connectDB, disconnectDB } from "../config/db.js";
import Course from "../models/Course.js";
import { addMissingLessonIds, hasMissingLessonIds } from "../utils/lessonIds.js";

// One-time, safe to repeat. Gives every existing lesson a permanent ID so progress can refer to it.
// It changes nothing else, and lessons that already have an ID are left alone.
try {
  await connectDB();

  const courses = await Course.collection.find({}, { projection: { title: 1, syllabus: 1 } }).toArray();
  let updated = 0;

  for (const course of courses) {
    if (!hasMissingLessonIds(course)) continue;
    await addMissingLessonIds(course._id);
    updated += 1;
    console.log(`Added lesson IDs: ${course.title}`);
  }

  console.log(updated === 0 ? "All lessons already have IDs." : `Done. ${updated} course(s) updated.`);
} catch (error) {
  console.error("Could not add lesson IDs.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}