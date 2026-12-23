import Course from "../models/Course.js";

// Checks the Course model rules without connecting to the database or saving anything.
const valid = {
  title: "Sample Validation Course",
  slug: "sample-validation-course",
  shortDescription: "A short description for the validation check.",
  description: "A longer description that is comfortably above the minimum length.",
  category: "Programming",
  level: "Beginner",
  instructor: "Sample Instructor",
  duration: "4 weeks",
  price: 499,
  originalPrice: 999,
  syllabus: [{ title: "Intro", lessons: [{ title: "Welcome", duration: "5 min" }] }],
};

const invalid = {
  title: "x",
  slug: "Not A Slug!",
  level: "Expert",
  price: -5,
  originalPrice: 1,
  thumbnail: "javascript:alert(1)",
  syllabus: [{ title: "", lessons: [{ title: "ok lesson", videoUrl: "ftp://example.com/v" }] }],
};

const validError = new Course(valid).validateSync();
const invalidError = new Course(invalid).validateSync();

console.log(validError ? "FAIL: a valid course was rejected" : "PASS: a valid course is accepted");
console.log(new Course({ ...valid }).isPublished === false ? "PASS: new courses default to unpublished" : "FAIL: default isPublished");

if (invalidError) {
  console.log("PASS: an invalid course is rejected. Problems found:");
  for (const [path, issue] of Object.entries(invalidError.errors)) {
    console.log(`  - ${path}: ${issue.message}`);
  }
} else {
  console.log("FAIL: an invalid course was accepted");
}