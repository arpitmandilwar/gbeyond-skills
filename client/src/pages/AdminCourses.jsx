import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import FilterSelect from "../components/FilterSelect.jsx";
import Pagination from "../components/Pagination.jsx";
import SearchInput from "../components/SearchInput.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { deleteCourse, listAdminCourses, setCoursePublished } from "../services/adminCourseService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatPrice } from "../utils/format.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
];

function CourseRow({ course, busy, onTogglePublish, onDelete }) {
  return (
    <li className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-words text-base font-bold text-navy">{course.title}</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              course.isPublished ? "bg-success-soft text-success" : "bg-slate-100 text-slate-600"
            }`}
          >
            {course.isPublished ? "Published" : "Draft"}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {course.category} · {course.level} · {course.duration} · {formatPrice(course.price)}
        </p>
        <p className="mt-1 break-all text-xs text-slate-500">
          /courses/{course.slug} · Updated {formatDate(course.updatedAt)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to={`/admin/courses/edit/${course.id}`} className="btn-secondary">
          Edit
        </Link>
        <button
          type="button"
          onClick={() => onTogglePublish(course)}
          disabled={busy}
          className="btn-secondary disabled:opacity-60"
        >
          {course.isPublished ? "Unpublish" : "Publish"}
        </button>
        <button
          type="button"
          onClick={() => onDelete(course)}
          disabled={busy || course.isPublished}
          title={course.isPublished ? "Unpublish this course before deleting it" : undefined}
          className="btn-secondary text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export default function AdminCourses() {
  const { refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialStatus = STATUSES.some((item) => item.value === searchParams.get("status"))
    ? searchParams.get("status")
    : "all";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }
  const [categories, setCategories] = useState([]);

  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // The notice came from the form page through the router. Clear it so a refresh does not repeat it.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  // Wait until the admin stops typing before asking the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim().replace(/\s+/g, " ");
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const requestKey = JSON.stringify([search, category, level, status, page, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    listAdminCourses(
      {
        search: search || undefined,
        category: category || undefined,
        level: level || undefined,
        status: status === "all" ? undefined : status,
        page,
        limit: PAGE_SIZE,
      },
      controller.signal
    )
      .then((data) => {
        setCategories(data.filters.categories);
        setResult({ key: requestKey, data });
      })
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser(); // expired session: the route guard sends the admin to login
          return;
        }
        setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, search, category, level, status, page, refreshUser]);

  const isCurrent = result !== null && result.key === requestKey;
  const loading = !isCurrent;
  const error = isCurrent ? result.error : undefined;
  const data = result?.data;
  const courses = data?.courses ?? [];
  const hasFilters = searchInput.trim() !== "" || category !== "" || level !== "" || status !== "all";

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setLevel("");
    setStatus("all");
    setPage(1);
  };

  const reload = () => setRetryCount((count) => count + 1);

  const handleTogglePublish = async (course) => {
    if (busyId) return;
    setBusyId(course.id);
    setNotice("");
    setActionError("");
    try {
      const response = await setCoursePublished(course.id, !course.isPublished);
      setNotice(`"${course.title}": ${response.message}`);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setActionError(describeApiError(failure));
    } finally {
      setBusyId(null);
    }
  };

  const askDelete = (course) => {
    setDeleteError("");
    setToDelete(course);
  };

  const cancelDelete = () => {
    if (deleting) return;
    setToDelete(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteCourse(toDelete.id);
      setNotice(`"${toDelete.title}" was deleted.`);
      setActionError("");
      setToDelete(null);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setDeleteError(describeApiError(failure));
    } finally {
      setDeleting(false);
    }
  };

  let statusText = "Loading courses...";
  if (error) statusText = "";
  else if (data && loading) statusText = "Updating results...";
  else if (data) {
    const { total, page: current, limit } = data.pagination;
    statusText =
      courses.length > 0
        ? `Showing ${(current - 1) * limit + 1}–${Math.min(current * limit, total)} of ${total} courses`
        : total === 0
          ? "No courses match your filters"
          : `${total} courses found`;
  }

  return (
    <AdminLayout
      title="Courses"
      subtitle="Create, edit, publish and remove courses."
      actions={
        <Link to="/admin/courses/new" className="btn-primary w-full shrink-0 sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add course
        </Link>
      }
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant="success">{notice}</StatusMessage>
        </div>
      )}
      {actionError && (
        <div className="mb-6">
          <StatusMessage variant="error">{actionError}</StatusMessage>
        </div>
      )}

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <SearchInput
              id="admin-course-search"
              label="Search"
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Title, slug or instructor"
            />
          </div>
          <FilterSelect
            id="admin-course-category"
            label="Category"
            value={category}
            onChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
            options={categories}
            allLabel="All categories"
          />
          <FilterSelect
            id="admin-course-level"
            label="Level"
            value={level}
            onChange={(value) => {
              setLevel(value);
              setPage(1);
            }}
            options={LEVELS}
            allLabel="All levels"
          />
        </div>

        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUSES.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={status === item.value}
              onClick={() => {
                setStatus(item.value);
                setPage(1);
              }}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                status === item.value
                  ? "border-brand bg-brand text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:text-brand"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-600">
            {statusText}
          </p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Reset filters
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {error ? (
          <div className="space-y-4">
            <StatusMessage variant="error" title="We could not load the courses">
              {error}
            </StatusMessage>
            <button type="button" onClick={reload} className="btn-primary">
              Try again
            </button>
          </div>
        ) : !data ? (
          <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
            <span
              className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
              aria-hidden="true"
            />
            Loading courses...
          </div>
        ) : courses.length > 0 ? (
          <ul aria-busy={loading} className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {courses.map((course) => (
              <CourseRow
                key={course.id}
                course={course}
                busy={busyId !== null || loading}
                onTogglePublish={handleTogglePublish}
                onDelete={askDelete}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No courses found"
            message={
              hasFilters
                ? "No course matches these filters. Try different words or reset the filters."
                : "There are no courses yet. Add your first course to get started."
            }
          >
            {data.pagination.total > 0 ? (
              <button type="button" onClick={() => setPage(1)} className="btn-primary">
                Back to the first page
              </button>
            ) : hasFilters ? (
              <button type="button" onClick={resetFilters} className="btn-primary">
                Reset filters
              </button>
            ) : (
              <Link to="/admin/courses/new" className="btn-primary">
                Add course
              </Link>
            )}
          </EmptyState>
        )}

        {courses.length > 0 && (
          <p className="mt-4 text-xs text-slate-500">To delete a published course, unpublish it first.</p>
        )}
      </div>

      {data && !error && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          onChange={setPage}
          disabled={loading}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this course?"
        confirmLabel="Delete course"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      >
        <p>
          <strong className="text-navy">“{toDelete?.title}”</strong> will be permanently deleted. This cannot be
          undone.
        </p>
      </ConfirmDialog>
    </AdminLayout>
  );
}