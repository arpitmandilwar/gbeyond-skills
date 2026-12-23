import { Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Courses from "./pages/Courses.jsx";
import CourseDetails from "./pages/CourseDetails.jsx";
import Internships from "./pages/Internships.jsx";
import InternshipDetails from "./pages/InternshipDetails.jsx";
import Jobs from "./pages/Jobs.jsx";
import JobDetails from "./pages/JobDetails.jsx";
import About from "./pages/About.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import Profile from "./pages/Profile.jsx";
import MyLearning from "./pages/MyLearning.jsx";
import AdminInternshipEditor from "./pages/AdminInternshipEditor.jsx";
import MyApplications from "./pages/MyApplications.jsx";
import ApplicationDetails from "./pages/ApplicationDetails.jsx";
import MyCertificates from "./pages/MyCertificates.jsx";
import VerifyCertificate from "./pages/VerifyCertificate.jsx";
import LearnCourse from "./pages/LearnCourse.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";
import AdminUserDetails from "./pages/AdminUserDetails.jsx";
import AdminCompanies from "./pages/AdminCompanies.jsx";
import AdminCompanyDetails from "./pages/AdminCompanyDetails.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminCourses from "./pages/AdminCourses.jsx";
import AdminCourseEditor from "./pages/AdminCourseEditor.jsx";
import AdminCertificates from "./pages/AdminCertificates.jsx";
import AdminJobEditor from "./pages/AdminJobEditor.jsx";
import AdminModerationList from "./pages/AdminModerationList.jsx";
import AdminListingDetails from "./pages/AdminListingDetails.jsx";
import AdminApplications from "./pages/AdminApplications.jsx";
import AdminApplicationDetails from "./pages/AdminApplicationDetails.jsx";
import EmployerRegister from "./pages/EmployerRegister.jsx";
import EmployerDashboard from "./pages/EmployerDashboard.jsx";
import EmployerCompanyProfile from "./pages/EmployerCompanyProfile.jsx";
import EmployerListings from "./pages/EmployerListings.jsx";
import EmployerListingEditor from "./pages/EmployerListingEditor.jsx";
import EmployerApplications from "./pages/EmployerApplications.jsx";
import EmployerApplicationDetails from "./pages/EmployerApplicationDetails.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import NotFound from "./pages/NotFound.jsx";
import Notifications from "./pages/Notifications.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:courseId" element={<CourseDetails />} />
        <Route path="internships" element={<Internships />} />
        <Route path="internships/:slug" element={<InternshipDetails />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="jobs/:slug" element={<JobDetails />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="register/employer" element={<EmployerRegister />} />

        {/* Public: anyone with a certificate ID can verify it. */}
        <Route path="verify-certificate/:certificateId" element={<VerifyCertificate />} />

        {/* Any logged-in user (student, employer or admin). The page picks the layout for the role. */}
        <Route element={<ProtectedRoute />}>
          <Route path="notifications" element={<Notifications />} />
        </Route>

        {/* Student pages */}
        <Route element={<ProtectedRoute roles={["student"]} />}>
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="my-learning" element={<MyLearning />} />
          <Route path="my-applications" element={<MyApplications />} />
          <Route path="my-applications/:id" element={<ApplicationDetails />} />
          <Route path="my-applications/internships/:id" element={<ApplicationDetails kind="internship" />} />
          <Route path="my-certificates" element={<MyCertificates />} />
        </Route>

        {/* Learning page: an enrolled student, or an admin previewing. The backend checks enrolment. */}
        <Route element={<ProtectedRoute roles={["student", "admin"]} />}>
          <Route path="learn/:courseId" element={<LearnCourse />} />
        </Route>

        {/* Admin pages. The backend enforces the admin role on every admin API call. */}
        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="admin/users/:id" element={<AdminUserDetails />} />
          <Route path="admin/companies" element={<AdminCompanies />} />
          <Route path="admin/companies/:id" element={<AdminCompanyDetails />} />
          <Route path="admin/dashboard" element={<AdminDashboard />} />
          <Route path="admin/courses" element={<AdminCourses />} />
          <Route path="admin/courses/new" element={<AdminCourseEditor mode="create" />} />
          <Route path="admin/courses/edit/:id" element={<AdminCourseEditor mode="edit" />} />
          <Route path="admin/certificates" element={<AdminCertificates />} />
          <Route path="admin/jobs" element={<AdminModerationList key="job" kind="job" />} />
          <Route path="admin/internships" element={<AdminModerationList key="internship" kind="internship" />} />
          <Route path="admin/moderation/jobs/:id" element={<AdminListingDetails key="job" kind="job" />} />
          <Route path="admin/moderation/internships/:id" element={<AdminListingDetails key="internship" kind="internship" />} />
          <Route path="admin/applications" element={<AdminApplications />} />
          <Route path="admin/applications/:type/:id" element={<AdminApplicationDetails />} />
          <Route path="admin/jobs/new" element={<AdminJobEditor mode="create" />} />
          <Route path="admin/jobs/edit/:id" element={<AdminJobEditor mode="edit" />} />
          <Route path="admin/internships/new" element={<AdminInternshipEditor mode="create" />} />
          <Route path="admin/internships/edit/:id" element={<AdminInternshipEditor mode="edit" />} />
        </Route>

        {/* Employer pages. The backend enforces the employer role on every employer API call. */}
        <Route element={<ProtectedRoute roles={["employer"]} />}>
          <Route path="employer/dashboard" element={<EmployerDashboard />} />
          <Route path="employer/company-profile" element={<EmployerCompanyProfile />} />
          <Route path="employer/jobs" element={<EmployerListings key="job" kind="job" />} />
          <Route path="employer/jobs/new" element={<EmployerListingEditor key="job" kind="job" />} />
          <Route path="employer/jobs/:id/edit" element={<EmployerListingEditor key="job" kind="job" />} />
          <Route path="employer/internships" element={<EmployerListings key="internship" kind="internship" />} />
          <Route path="employer/internships/new" element={<EmployerListingEditor key="internship" kind="internship" />} />
          <Route path="employer/internships/:id/edit" element={<EmployerListingEditor key="internship" kind="internship" />} />
          <Route path="employer/applications" element={<EmployerApplications />} />
          <Route path="employer/applications/:type/:id" element={<EmployerApplicationDetails />} />
        </Route>

        <Route path="contact" element={<ComingSoon title="Contact us" />} />
        <Route path="privacy" element={<ComingSoon title="Privacy Policy" />} />
        <Route path="terms" element={<ComingSoon title="Terms and Conditions" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}