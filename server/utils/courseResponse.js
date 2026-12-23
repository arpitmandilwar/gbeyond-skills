// Public shapes for courses. Fields are listed one by one, so internal database fields
// (such as __v) are never sent by accident.

export const COURSE_LIST_FIELDS =
  "slug title shortDescription category level instructor thumbnail price originalPrice duration language skills isDemo";

export const ADMIN_LIST_FIELDS =
  "slug title category level instructor price originalPrice duration isPublished isDemo createdAt updatedAt";

export const toCourseSummary = (course) => ({
  slug: course.slug,
  title: course.title,
  shortDescription: course.shortDescription,
  category: course.category,
  level: course.level,
  instructor: course.instructor,
  thumbnail: course.thumbnail,
  price: course.price,
  originalPrice: course.originalPrice,
  duration: course.duration,
  language: course.language,
  skills: course.skills ?? [],
  isDemo: Boolean(course.isDemo),
});

// The public details show the syllabus outline only. Lesson IDs and video links are lesson
// content and are sent only by the learning API, to enrolled students and admins.
export const toCourseDetail = (course) => ({
  id: String(course._id),
  ...toCourseSummary(course),
  description: course.description,
  prerequisites: course.prerequisites ?? [],
  learningOutcomes: course.learningOutcomes ?? [],
  syllabus: (course.syllabus ?? []).map((section) => ({
    title: section.title,
    lessons: (section.lessons ?? []).map((lesson) => ({
      title: lesson.title,
      description: lesson.description ?? "",
      duration: lesson.duration ?? "",
    })),
  })),
  createdAt: course.createdAt,
  updatedAt: course.updatedAt,
});

const toLessonWithContent = (lesson) => ({
  id: lesson._id ? String(lesson._id) : "",
  title: lesson.title,
  description: lesson.description ?? "",
  duration: lesson.duration ?? "",
  videoUrl: lesson.videoUrl ?? "",
});

// Admin shapes add the id, the publishing status, and the lesson IDs and video links
// that the edit form needs. The IDs are sent back unchanged when a course is saved,
// which is what keeps students' progress attached to the right lessons.
export const toAdminCourseDetail = (course) => ({
  ...toCourseDetail(course),
  id: String(course._id),
  isPublished: Boolean(course.isPublished),
  syllabus: (course.syllabus ?? []).map((section) => ({
    title: section.title,
    lessons: (section.lessons ?? []).map(toLessonWithContent),
  })),
});

export const toAdminCourseSummary = (course) => ({
  id: String(course._id),
  slug: course.slug,
  title: course.title,
  category: course.category,
  level: course.level,
  instructor: course.instructor,
  price: course.price,
  originalPrice: course.originalPrice,
  duration: course.duration,
  isPublished: Boolean(course.isPublished),
  isDemo: Boolean(course.isDemo),
  createdAt: course.createdAt,
  updatedAt: course.updatedAt,
});

// The learning shape: the lessons with everything needed to study them.
export const toLearningCourse = (course) => ({
  id: String(course._id),
  slug: course.slug,
  title: course.title,
  shortDescription: course.shortDescription,
  description: course.description,
  category: course.category,
  level: course.level,
  instructor: course.instructor,
  thumbnail: course.thumbnail ?? "",
  duration: course.duration,
  language: course.language,
  isPublished: Boolean(course.isPublished),
  syllabus: (course.syllabus ?? []).map((section) => ({
    title: section.title,
    lessons: (section.lessons ?? []).map(toLessonWithContent),
  })),
});