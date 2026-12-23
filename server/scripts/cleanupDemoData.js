import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import config from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import Course from "../models/Course.js";
import Job from "../models/Job.js";
import Internship from "../models/Internship.js";
import User from "../models/User.js";

// Removes confirmed demo content. It is a DRY RUN unless you pass --confirm.
//
//   npm run cleanup:demo                      dry run: lists what would be deleted, deletes nothing
//   npm run cleanup:demo -- --list-listings   prints every job and internship so you can pick real demo ones
//   npm run cleanup:demo -- --confirm         deletes the demo courses that are safe to delete
//   npm run cleanup:demo -- --job-slug=a,b --internship-slug=c --confirm
//
// What counts as demo:
//   - Courses: only documents with isDemo: true.
//   - Jobs and internships have no demo marker in the database, so NOTHING is guessed. They are deleted only
//     when you name their slug yourself with --job-slug or --internship-slug.
// Anything that real data points to (an enrollment, certificate, application...) is never deleted.

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const listArg = (name) =>
  args
    .filter((arg) => arg.startsWith(`${name}=`))
    .flatMap((arg) => arg.slice(name.length + 1).split(","))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

const CONFIRM = flag("--confirm");
const LIST_LISTINGS = flag("--list-listings");
const JOB_SLUGS = listArg("--job-slug");
const INTERNSHIP_SLUGS = listArg("--internship-slug");

if (config.isProduction && !flag("--allow-production")) {
  console.error("Refusing to run while NODE_ENV is production. Add --allow-production only if you really mean it.");
  process.exit(1);
}

// Collections that only hold copies of an id (notices, logs) never block a deletion.
const NON_BLOCKING = new Set([
  "courses",
  "jobs",
  "internships",
  "users",
  "notifications",
  "notificationpreferences",
  "adminactionlogs",
]);

const COURSE_FIELDS = ["course", "courseId"];
const JOB_FIELDS = ["job", "jobId"];
const INTERNSHIP_FIELDS = ["internship", "internshipId"];

// Returns [{ collection, count }] for every collection that holds a document pointing at this id.
async function findReferences(db, collections, fields, id) {
  const values = [id, String(id)];
  const query = { $or: fields.map((field) => ({ [field]: { $in: values } })) };
  const found = [];
  for (const name of collections) {
    const count = await db.collection(name).countDocuments(query, { limit: 1 });
    if (count > 0) found.push({ collection: name, count });
  }
  return found;
}

const describe = (references) => references.map((item) => item.collection).join(", ");

async function classify(db, collections, items, fields, label) {
  const deletable = [];
  const blocked = [];
  for (const item of items) {
    const references = await findReferences(db, collections, fields, item._id);
    (references.length ? blocked : deletable).push({ item, references });
  }
  console.log(`\n${label}: ${items.length} matched, ${deletable.length} safe to delete, ${blocked.length} kept`);
  for (const { item } of deletable) console.log(`  DELETE  ${item.slug}  (${item.title})`);
  for (const { item, references } of blocked) {
    console.log(`  KEEP    ${item.slug}  (${item.title})  - real data points to it: ${describe(references)}`);
  }
  return { deletable: deletable.map((entry) => entry.item), blocked: blocked.map((entry) => entry.item) };
}

async function listListings(db, collections) {
  for (const [label, Model, fields] of [
    ["Jobs", Job, JOB_FIELDS],
    ["Internships", Internship, INTERNSHIP_FIELDS],
  ]) {
    const items = await Model.find().sort({ createdAt: 1 }).lean();
    const creators = await User.find({ _id: { $in: items.map((item) => item.createdBy) } })
      .select("role email")
      .lean();
    const byId = new Map(creators.map((user) => [String(user._id), user]));
    console.log(`\n${label}: ${items.length}`);
    for (const item of items) {
      const creator = byId.get(String(item.createdBy));
      const references = await findReferences(db, collections, fields, item._id);
      console.log(
        `  ${item.slug} | ${item.title} | ${item.companyName} | ${item.status}${item.isPublished ? "/published" : ""}` +
          ` | by ${creator ? `${creator.role} ${creator.email}` : "unknown"}` +
          ` | ${references.length ? `referenced by: ${describe(references)}` : "no references"}`
      );
    }
  }
}

function writeBackup(data) {
  const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "backups");
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `demo-cleanup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  const EJSON = mongoose.mongo?.BSON?.EJSON;
  fs.writeFileSync(file, EJSON ? EJSON.stringify(data, null, 2) : JSON.stringify(data, null, 2), { flag: "wx" });
  return file;
}

try {
  await connectDB();
  const db = mongoose.connection.db;
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(CONFIRM ? "MODE: DELETE (--confirm given)" : "MODE: DRY RUN (nothing will be deleted)");

  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((entry) => entry.name);
  const collections = names.filter((name) => !name.startsWith("system.") && !NON_BLOCKING.has(name));

  if (LIST_LISTINGS) {
    await listListings(db, collections);
    console.log("\nNothing was changed. Pick slugs yourself and pass them with --job-slug / --internship-slug.");
  } else {
    const demoCourses = await Course.find({ isDemo: true }).sort({ createdAt: 1 }).lean();
    const courses = await classify(db, collections, demoCourses, COURSE_FIELDS, "Demo courses (isDemo: true)");

    // Courses that look like sample content but are NOT marked isDemo are only reported, never deleted.
    const lookalikes = await Course.find({ isDemo: { $ne: true }, instructor: /sample content/i }).select("slug title").lean();
    if (lookalikes.length) {
      console.log("\nNot marked isDemo but the instructor says 'sample content' (left alone, check them yourself):");
      for (const course of lookalikes) console.log(`  ${course.slug}  (${course.title})`);
    }

    const jobsFound = JOB_SLUGS.length ? await Job.find({ slug: { $in: JOB_SLUGS } }).lean() : [];
    const internshipsFound = INTERNSHIP_SLUGS.length
      ? await Internship.find({ slug: { $in: INTERNSHIP_SLUGS } }).lean()
      : [];
    for (const slug of JOB_SLUGS) if (!jobsFound.some((job) => job.slug === slug)) console.log(`\nNo job with slug "${slug}".`);
    for (const slug of INTERNSHIP_SLUGS) {
      if (!internshipsFound.some((item) => item.slug === slug)) console.log(`\nNo internship with slug "${slug}".`);
    }
    const jobs = await classify(db, collections, jobsFound, JOB_FIELDS, "Jobs you named");
    const internships = await classify(db, collections, internshipsFound, INTERNSHIP_FIELDS, "Internships you named");

    if (!JOB_SLUGS.length && !INTERNSHIP_SLUGS.length) {
      console.log("\nJobs and internships have no demo marker, so none were selected. Run with --list-listings to review them.");
    }

    const total = courses.deletable.length + jobs.deletable.length + internships.deletable.length;
    if (!CONFIRM) {
      console.log(`\nDRY RUN: ${total} document(s) would be deleted. Nothing was changed. Add --confirm to delete them.`);
    } else if (total === 0) {
      console.log("\nNothing to delete.");
    } else {
      const backup = writeBackup({
        createdAt: new Date().toISOString(),
        database: mongoose.connection.name,
        courses: courses.deletable,
        jobs: jobs.deletable,
        internships: internships.deletable,
      });
      console.log(`\nBackup written: ${backup}`);

      // Each delete repeats the safety condition, so a record changed in the meantime is not removed by mistake.
      const c = await Course.deleteMany({ _id: { $in: courses.deletable.map((x) => x._id) }, isDemo: true });
      const j = await Job.deleteMany({ _id: { $in: jobs.deletable.map((x) => x._id) }, slug: { $in: JOB_SLUGS } });
      const i = await Internship.deleteMany({
        _id: { $in: internships.deletable.map((x) => x._id) },
        slug: { $in: INTERNSHIP_SLUGS },
      });
      console.log(`Deleted: ${c.deletedCount} course(s), ${j.deletedCount} job(s), ${i.deletedCount} internship(s).`);
    }
  }
} catch (error) {
  console.error("Cleanup failed. Nothing further was changed.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}