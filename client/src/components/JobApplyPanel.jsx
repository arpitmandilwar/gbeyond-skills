import ApplyPanel from "./ApplyPanel.jsx";

// The apply area of the job details page. All the logic is in ApplyPanel.
export default function JobApplyPanel({ job }) {
  return <ApplyPanel kind="job" item={job} />;
}