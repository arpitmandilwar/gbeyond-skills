import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { createCourse, updateCourse } from "../services/adminCourseService.js";
import { describeApiError } from "../utils/apiError.js";
import {
  COURSE_LEVELS,
  buildCoursePayload,
  emptyLesson,
  emptySection,
  validateCourseForm,
} from "../utils/courseForm.js";
import { slugify } from "../utils/slugify.js";

function Panel({ title, description, children }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="text-lg font-bold text-navy">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function TextArea({ id, label, value, onChange, error, hint, rows = 4, required = true, maxLength }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy}
        aria-required={required ? "true" : "false"}
        className={`input-field ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/30" : ""}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function Toggle({ checked, onChange, title, children }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-5 w-5 rounded border-slate-300 text-brand focus:ring-brand"
      />
      <span>
        <span className="block font-medium text-navy">{title}</span>
        <span className="text-slate-500">{children}</span>
      </span>
    </label>
  );
}

const idleStatus = { type: "idle", message: "" };
const idFor = (key) => key.replaceAll(".", "-");
const withoutSyllabusErrors = (errors) =>
Object.fromEntries(Object.entries(errors).filter(([key]) => !key.startsWith("syllabus")));
const withoutKeys = (object, keys) =>
Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));

export default function CourseForm({ mode, courseId, initialValues }) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [values, setValues] = useState(initialValues);
  const [slugEdited, setSlugEdited] = useState(mode === "edit"); // stop auto-filling the slug once it is edited
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(idleStatus);
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const submitting = status.type === "submitting";

  const set = (name) => (value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => withoutKeys(current, [name]));
  };

  const setTitle = (value) => {
    setValues((current) => ({
      ...current,
      title: value,
      slug: slugEdited ? current.slug : slugify(value),
    }));
    setErrors((current) => withoutKeys(current, ["title", "slug"]));
  };

  const setSlug = (value) => {
    setSlugEdited(true);
    set("slug")(value.toLowerCase());
  };

  // Syllabus editing
  const changeSyllabus = (update) => {
    setValues((current) => ({ ...current, syllabus: update(current.syllabus) }));
    setErrors(withoutSyllabusErrors);
  };
  const addSection = () => changeSyllabus((sections) => [...sections, emptySection()]);
  const removeSection = (i) => changeSyllabus((sections) => sections.filter((_, index) => index !== i));
  const updateSection = (i, patch) =>
    changeSyllabus((sections) => sections.map((s, index) => (index === i ? { ...s, ...patch } : s)));
  const addLesson = (i) =>
    changeSyllabus((sections) =>
      sections.map((s, index) => (index === i ? { ...s, lessons: [...s.lessons, emptyLesson()] } : s))
    );
  const removeLesson = (i, j) =>
    changeSyllabus((sections) =>
      sections.map((s, index) => (index === i ? { ...s, lessons: s.lessons.filter((_, k) => k !== j) } : s))
    );
  const updateLesson = (i, j, patch) =>
    changeSyllabus((sections) =>
      sections.map((s, index) =>
        index === i ? { ...s, lessons: s.lessons.map((l, k) => (k === j ? { ...l, ...patch } : l)) } : s
      )
    );

  const focusFirst = (fieldErrors) => {
    const first = Object.keys(fieldErrors).find((key) => document.getElementById(idFor(key)));
    if (first) document.getElementById(idFor(first))?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const clientErrors = validateCourseForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus({ type: "error", message: "Please correct the highlighted fields." });
      focusFirst(clientErrors);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setStatus({ type: "submitting", message: "" });

    try {
      const payload = buildCoursePayload(values);
      const result =
        mode === "create" ? await createCourse(payload) : await updateCourse(courseId, payload);
      navigate("/admin/courses", {
        state: { notice: `"${result.course.title}" was ${mode === "create" ? "created" : "updated"}.` },
      });
    } catch (error) {
      if (error.response?.status === 401) {
        // The session has expired. Clearing it sends the admin to the login page.
        await refreshUser();
        return;
      }
      const data = error.response?.data;
      const fieldErrors = data?.errors && typeof data.errors === "object" ? data.errors : {};
      setErrors(fieldErrors);
      setStatus({ type: "error", message: data?.message || describeApiError(error) });
      focusFirst(fieldErrors);
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6" aria-busy={submitting}>
      <Panel title="Basic information">
        <FormField id="title" label="Title" value={values.title} onChange={setTitle} error={errors.title} maxLength={120} />
        <FormField
          id="slug"
          label="Slug (web address)"
          value={values.slug}
          onChange={setSlug}
          error={errors.slug}
          maxLength={100}
          hint={`The course link will be /courses/${values.slug || "your-course"}`}
        />
        <FormField
          id="shortDescription"
          label="Short description"
          value={values.shortDescription}
          onChange={set("shortDescription")}
          error={errors.shortDescription}
          maxLength={200}
          hint="Shown on course cards. 10 to 200 characters."
        />
        <TextArea
          id="description"
          label="Full description"
          rows={6}
          value={values.description}
          onChange={set("description")}
          error={errors.description}
          maxLength={5000}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="category"
            label="Category"
            value={values.category}
            onChange={set("category")}
            error={errors.category}
            maxLength={50}
            hint="For example Programming, Web Development or Database."
          />
          <FormField
            id="level"
            label="Level"
            value={values.level}
            onChange={set("level")}
            error={errors.level}
            options={COURSE_LEVELS}
            placeholder="Select a level"
          />
          <FormField
            id="instructor"
            label="Instructor"
            value={values.instructor}
            onChange={set("instructor")}
            error={errors.instructor}
            maxLength={100}
          />
          <FormField
            id="duration"
            label="Duration"
            value={values.duration}
            onChange={set("duration")}
            error={errors.duration}
            maxLength={50}
            hint="For example 6 weeks."
          />
          <FormField
            id="language"
            label="Language"
            value={values.language}
            onChange={set("language")}
            error={errors.language}
            maxLength={30}
          />
          <FormField
            id="thumbnail"
            label="Thumbnail URL"
            type="url"
            value={values.thumbnail}
            onChange={set("thumbnail")}
            error={errors.thumbnail}
            required={false}
            placeholder="https://..."
            hint="Optional."
          />
        </div>
      </Panel>

      <Panel title="Pricing" description="Amounts are in Indian rupees. Use 0 for a free course.">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="price"
            label="Price"
            inputMode="decimal"
            value={values.price}
            onChange={set("price")}
            error={errors.price}
          />
          <FormField
            id="originalPrice"
            label="Original price"
            inputMode="decimal"
            value={values.originalPrice}
            onChange={set("originalPrice")}
            error={errors.originalPrice}
            required={false}
            hint="Optional. The price before a discount, or 0."
          />
        </div>
      </Panel>

      <Panel title="What students get">
        <FormField
          id="skills"
          label="Skills"
          value={values.skills}
          onChange={set("skills")}
          error={errors.skills}
          required={false}
          placeholder="Python, Problem Solving"
          hint="Separate skills with commas. Up to 20."
        />
        <TextArea
          id="prerequisites"
          label="Prerequisites"
          value={values.prerequisites}
          onChange={set("prerequisites")}
          error={errors.prerequisites}
          required={false}
          hint="One per line."
        />
        <TextArea
          id="learningOutcomes"
          label="Learning outcomes"
          value={values.learningOutcomes}
          onChange={set("learningOutcomes")}
          error={errors.learningOutcomes}
          required={false}
          hint="One per line. These appear under “What You Will Learn”."
        />
      </Panel>

      <Panel title="Syllabus" description="Group lessons into sections. Video links are optional and are only stored, not played.">
        {errors.syllabus && <p className="text-sm font-medium text-red-600">{errors.syllabus}</p>}

        {values.syllabus.length === 0 && <p className="text-sm text-slate-500">No sections yet.</p>}

        <div className="space-y-5">
          {values.syllabus.map((section, i) => (
            <fieldset key={i} className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <legend className="px-2 text-sm font-semibold text-navy">Section {i + 1}</legend>
              <div className="flex items-end gap-3">
                <FormField
                  id={`syllabus-${i}-title`}
                  label="Section title"
                  className="min-w-0 flex-1"
                  value={section.title}
                  onChange={(value) => updateSection(i, { title: value })}
                  error={errors[`syllabus.${i}.title`]}
                  maxLength={150}
                />
                <button
                  type="button"
                  onClick={() => removeSection(i)}
                  aria-label={`Remove section ${i + 1}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:border-red-300 hover:text-red-700"
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {errors[`syllabus.${i}.lessons`] && (
                <p className="mt-2 text-sm font-medium text-red-600">{errors[`syllabus.${i}.lessons`]}</p>
              )}

              <div className="mt-4 space-y-4">
                {section.lessons.map((lesson, j) => (
                  <div key={j} className="rounded-lg bg-slate-50 p-3 sm:p-4">
                    <div className="flex items-end gap-3">
                      <FormField
                        id={`syllabus-${i}-lessons-${j}-title`}
                        label={`Lesson ${j + 1} title`}
                        className="min-w-0 flex-1"
                        value={lesson.title}
                        onChange={(value) => updateLesson(i, j, { title: value })}
                        error={errors[`syllabus.${i}.lessons.${j}.title`]}
                        maxLength={150}
                      />
                      <button
                        type="button"
                        onClick={() => removeLesson(i, j)}
                        aria-label={`Remove lesson ${j + 1} of section ${i + 1}`}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:border-red-300 hover:text-red-700"
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <FormField
                        id={`syllabus-${i}-lessons-${j}-duration`}
                        label="Duration"
                        value={lesson.duration}
                        onChange={(value) => updateLesson(i, j, { duration: value })}
                        error={errors[`syllabus.${i}.lessons.${j}.duration`]}
                        required={false}
                        maxLength={30}
                        placeholder="10 min"
                      />
                      <FormField
                        id={`syllabus-${i}-lessons-${j}-videoUrl`}
                        label="Video link"
                        type="url"
                        value={lesson.videoUrl}
                        onChange={(value) => updateLesson(i, j, { videoUrl: value })}
                        error={errors[`syllabus.${i}.lessons.${j}.videoUrl`]}
                        required={false}
                        placeholder="https://..."
                      />
                    </div>
                    <FormField
                      id={`syllabus-${i}-lessons-${j}-description`}
                      label="Description"
                      className="mt-3"
                      value={lesson.description}
                      onChange={(value) => updateLesson(i, j, { description: value })}
                      error={errors[`syllabus.${i}.lessons.${j}.description`]}
                      required={false}
                      maxLength={500}
                    />
                  </div>
                ))}
              </div>

              <button type="button" onClick={() => addLesson(i)} className="btn-secondary mt-4">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add lesson
              </button>
            </fieldset>
          ))}
        </div>

        <button type="button" onClick={addSection} className="btn-secondary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add section
        </button>
      </Panel>

      <Panel title="Publishing">
        <Toggle
          checked={values.isPublished}
          onChange={(checked) => setValues((current) => ({ ...current, isPublished: checked }))}
          title="Published"
        >
          Visible to students on the public site. Leave this off to save the course as a draft.
        </Toggle>
      </Panel>

      {status.type === "error" && <StatusMessage variant="error">{status.message}</StatusMessage>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={submitting} className="btn-primary btn-lg w-full sm:w-auto">
          {submitting ? "Saving..." : mode === "create" ? "Create course" : "Save changes"}
        </button>
        <Link to="/admin/courses" className="btn-secondary btn-lg w-full sm:w-auto">
          Cancel
        </Link>
      </div>
    </form>
  );
}