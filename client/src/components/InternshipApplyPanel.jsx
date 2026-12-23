import ApplyPanel from "./ApplyPanel.jsx";

// The apply area of the internship details page. All the logic is in ApplyPanel.
export default function InternshipApplyPanel({ internship }) {
  return <ApplyPanel kind="internship" item={internship} />;
}