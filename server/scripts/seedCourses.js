import config from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import Course from "../models/Course.js";
import { sampleCourses } from "../data/sampleCourses.js";


// Demo data must never be created by accident. This script now does nothing unless you ask for it by name.
if (!process.argv.includes("--demo")) {
  console.error("Refusing to seed demo courses. GBeyond Skills shows real data only.");
  console.error("Run `node scripts/seedCourses.js --demo` only on a throwaway development database.");
  process.exit(1);
}

// Manual only: this script runs when you run `npm run seed:courses`, never on server start.
// Production is refused unless you add --allow-production on purpose.
if (config.isProduction && !process.argv.includes("--allow-production")) {
  console.error("Refusing to seed courses while NODE_ENV is production.");
  console.error("Sample courses are demonstration content. Add --allow-production only if you really mean it.");
  process.exit(1);
}

// A placeholder, not a real person.
const SAMPLE_INSTRUCTOR = "GBeyond Skills (sample content)";

let created = 0;
let skipped = 0;

try {
  await connectDB();
  await Course.init(); // makes sure the unique slug index exists before inserting

  // Courses are added one at a time, in order, so their creation order matches the list.
  for (const sample of sampleCourses) {
    // A course that already exists is never touched, so edits made later are not overwritten.
    if (await Course.exists({ slug: sample.slug })) {
      skipped += 1;
      console.log(`Skipped (already exists): ${sample.slug}`);
      continue;
    }

    try {
      await Course.create({
        ...sample,
        instructor: SAMPLE_INSTRUCTOR,
        price: 0,
        isPublished: true,
        isDemo: true,
      });
      created += 1;
      console.log(`Created: ${sample.slug}`);
    } catch (error) {
      if (error.code === 11000) {
        skipped += 1; // another run added it in the meantime
        console.log(`Skipped (already exists): ${sample.slug}`);
      } else {
        throw error;
      }
    }
  }

  console.log(`Done. Created ${created}, skipped ${skipped}.`);
} catch (error) {
  console.error("Seeding failed.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}