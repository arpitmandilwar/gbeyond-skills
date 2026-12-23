// Static site content: navigation, home page sections and footer links.
// This file holds no courses, jobs, internships or companies. Those always come from the API.

export const navLinks = [
  { label: "Home", to: "/" },
  { label: "Courses", to: "/courses" },
  { label: "Internships", to: "/internships" },
  { label: "Jobs", to: "/jobs" },
  { label: "About", to: "/about" },
];

export const platformCategories = [
  {
    id: "courses",
    title: "Courses",
    description: "Learn industry-relevant skills.",
    icon: "courses",
    to: "/courses",
    cta: "Browse courses",
  },
  {
    id: "internships",
    title: "Internships",
    description: "Gain practical experience.",
    icon: "internships",
    to: "/internships",
    cta: "See internships",
  },
  {
    id: "jobs",
    title: "Jobs",
    description: "Discover career opportunities.",
    icon: "jobs",
    to: "/jobs",
    cta: "Explore jobs",
  },
];

export const whyChooseUs = [
  {
    id: "student-focused",
    title: "Student-focused learning",
    description: "Content designed around what college students actually need to get started.",
    icon: "students",
  },
  {
    id: "practical-projects",
    title: "Practical projects",
    description: "Apply every concept in projects you can add to your resume and portfolio.",
    icon: "projects",
  },
  {
    id: "career-opportunities",
    title: "Career opportunities",
    description: "Courses, internships and fresher jobs together in one place.",
    icon: "career",
  },
  {
    id: "beginner-friendly",
    title: "Beginner-friendly resources",
    description: "Clear explanations and step-by-step paths, no prior experience required.",
    icon: "beginner",
  },
];

export const howItWorks = [
  {
    id: "learn",
    step: 1,
    title: "Learn new skills",
    description: "Pick a course that matches your goals and learn at your own pace.",
  },
  {
    id: "build",
    step: 2,
    title: "Build practical projects",
    description: "Turn what you learn into real projects that show your ability.",
  },
  {
    id: "explore",
    step: 3,
    title: "Explore career opportunities",
    description: "Discover internships and fresher jobs that fit your skills.",
  },
];

export const audienceTags = ["B.Tech", "BCA", "MCA", "BBA", "B.Com", "and more"];

export const footerLinks = {
  explore: [
    { label: "Courses", to: "/courses" },
    { label: "Internships", to: "/internships" },
    { label: "Careers", to: "/jobs" },
  ],
  company: [
    { label: "About us", to: "/about" },
    { label: "Contact us", to: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms and Conditions", to: "/terms" },
  ],
};