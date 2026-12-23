import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import CourseCard from "../components/CourseCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import FilterSelect from "../components/FilterSelect.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { fetchCourses } from "../services/courseService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const PAGE_SIZE = 9;
const LEVELS = ["Beginner", "Intermediate", "Advanced"];

function CourseSkeletons() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="card h-72 animate-pulse p-5">
          <div className="h-5 w-24 rounded-full bg-slate-100" />
          <div className="mt-5 h-5 w-3/4 rounded bg-slate-100" />
          <div className="mt-3 h-3 w-full rounded bg-slate-100" />
          <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
          <div className="mt-16 h-11 w-full rounded-lg bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function Courses() {
  const [searchInput, setSearchInput] = useState(""); // what the student is typing
  const [search, setSearch] = useState(""); // what is sent to the API, after a short pause
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }
  const [categories, setCategories] = useState([]);
  const listTopRef = useRef(null);

  // Wait until the student stops typing before asking the API.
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

  // Identifies the current set of filters. A result is "current" only when its key matches.
  const requestKey = JSON.stringify([search, category, level, page, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    fetchCourses(
      {
        search: search || undefined,
        category: category || undefined,
        level: level || undefined,
        page,
        limit: PAGE_SIZE,
      },
      controller.signal
    )
      .then((data) => {
        setCategories(data.filters.categories);
        setResult({ key: requestKey, data });
      })
      .catch((error) => {
        if (isCanceled(error)) return; // replaced by a newer request
        setResult({ key: requestKey, error: describeApiError(error) });
      });

    // An older request is cancelled, so a slow response can never overwrite a newer one.
    return () => controller.abort();
  }, [requestKey, search, category, level, page]);

  const isCurrent = result !== null && result.key === requestKey;
  const loading = !isCurrent;
  const error = isCurrent ? result.error : undefined;
  const data = result?.data; // may be from the previous filters while the next ones load
  const courses = data?.courses ?? [];
  const hasFilters = searchInput.trim() !== "" || category !== "" || level !== "";

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setLevel("");
    setPage(1);
  };

  const changeCategory = (value) => {
    setCategory(value);
    setPage(1);
  };

  const changeLevel = (value) => {
    setLevel(value);
    setPage(1);
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  let statusText = "Loading courses...";
  if (error) {
    statusText = "";
  } else if (data && loading) {
    statusText = "Updating results...";
  } else if (data) {
    const { total, page: current, limit } = data.pagination;
    if (courses.length > 0) {
      statusText = `Showing ${(current - 1) * limit + 1}–${Math.min(current * limit, total)} of ${total} courses`;
    } else {
      statusText = total === 0 ? "No courses match your filters" : `${total} courses found`;
    }
  }

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-10 sm:py-14">
          <p className="eyebrow">Courses</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
            Explore Courses
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Learn practical, career-oriented skills in programming, web development and databases,
            designed for college students.
          </p>
        </div>
      </section>

      <section className="section pt-8 sm:pt-10">
        <div className="container-page">
          <div ref={listTopRef} className="scroll-mt-24 space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_14rem] sm:items-end">
              <form role="search" onSubmit={(event) => event.preventDefault()}>
                <label htmlFor="course-search" className="sr-only">
                  Search courses by title or description
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="course-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search courses by title or description"
                    autoComplete="off"
                    maxLength={100}
                    className="input-field min-h-12 pl-11 pr-11 text-base"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </form>

              <FilterSelect
                id="course-level"
                label="Level"
                value={level}
                onChange={changeLevel}
                options={LEVELS}
                allLabel="All levels"
              />
            </div>

            <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
              {["", ...categories].map((option) => {
                const active = category === option;
                return (
                  <button
                    key={option || "all"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeCategory(option)}
                    className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                      active
                        ? "border-brand bg-brand text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:text-brand"
                    }`}
                  >
                    {option || "All"}
                  </button>
                );
              })}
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
                <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
                  Try again
                </button>
              </div>
            ) : !data ? (
              <CourseSkeletons />
            ) : courses.length > 0 ? (
              <div
                aria-busy={loading}
                className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                  loading ? "opacity-60" : ""
                }`}
              >
                {courses.map((course) => (
                  <CourseCard key={course.slug} course={course} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No courses found"
                message={
                  hasFilters
                    ? "We could not find a course that matches your search and filters. Try different words or reset the filters."
                    : "No courses have been published yet. Please check back soon."
                }
              >
                {data.pagination.total > 0 ? (
                  <button type="button" onClick={() => changePage(1)} className="btn-primary">
                    Back to the first page
                  </button>
                ) : (
                  hasFilters && (
                    <button type="button" onClick={resetFilters} className="btn-primary">
                      Reset filters
                    </button>
                  )
                )}
              </EmptyState>
            )}
          </div>

          {data && !error && (
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={changePage}
              disabled={loading}
            />
          )}
        </div>
      </section>
    </>
  );
}