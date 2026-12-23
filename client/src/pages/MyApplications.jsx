import { Link, useSearchParams } from "react-router-dom";
import ApplicationList from "../components/ApplicationList.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";

const TABS = [
  { kind: "job", param: "jobs", label: "Job applications", exploreTo: "/jobs", exploreLabel: "Explore Jobs" },
  { kind: "internship", param: "internships", label: "Internship applications", exploreTo: "/internships", exploreLabel: "Explore Internships" },
];

// Job applications and internship applications, in two tabs. The chosen tab is kept in the address
// (/my-applications?type=internships), so a refresh, the Back button and a shared link show the same tab.
export default function MyApplications() {
  const [params, setParams] = useSearchParams();
  const active = TABS.find((tab) => tab.param === params.get("type")) ?? TABS[0];

  const choose = (tab) => {
    setParams(tab.param === TABS[0].param ? {} : { type: tab.param }, { replace: true });
  };

  return (
    <DashboardLayout
      eyebrow="Student account"
      title="My Applications"
      subtitle="The jobs and internships you have applied for, and where each application stands."
      actions={
        <Link to={active.exploreTo} className="btn-secondary w-full shrink-0 sm:w-auto">
          {active.exploreLabel}
        </Link>
      }
    >
      <div role="tablist" aria-label="Application type" className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200">
        {TABS.map((tab) => {
          const selected = tab.kind === active.kind;
          return (
            <button
              key={tab.kind}
              type="button"
              role="tab"
              id={`applications-tab-${tab.kind}`}
              aria-selected={selected}
              aria-controls="applications-panel"
              onClick={() => choose(tab)}
              className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors ${
                selected ? "border-brand text-brand" : "border-transparent text-slate-600 hover:text-navy"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div id="applications-panel" role="tabpanel" aria-labelledby={`applications-tab-${active.kind}`}>
        <ApplicationList key={active.kind} kind={active.kind} />
      </div>
    </DashboardLayout>
  );
}