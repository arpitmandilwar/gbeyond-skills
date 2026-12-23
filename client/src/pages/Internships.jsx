import OpportunityBrowser from "../components/OpportunityBrowser.jsx";
import useOpportunityList from "../hooks/useOpportunityList.js";
import { listInternships } from "../services/internshipService.js";
import { INTERNSHIP_TYPES, WORK_MODES } from "../utils/internshipForm.js";
import { DURATION_OPTIONS, PAY_OPTIONS } from "../utils/internshipFormat.js";
import { plainOptions } from "../utils/opportunity.js";

const FILTER_KEYS = ["location", "workMode", "internshipType", "pay", "duration"];
const PAGE_SIZE = 9;

export default function Internships() {
  const list = useOpportunityList({ fetchList: listInternships, filterKeys: FILTER_KEYS, pageSize: PAGE_SIZE });

  const filters = [
    { key: "location", label: "Location", allLabel: "All locations", options: plainOptions(list.locations) },
    { key: "workMode", label: "Work mode", allLabel: "All work modes", options: plainOptions(WORK_MODES) },
    { key: "internshipType", label: "Internship type", allLabel: "All types", options: plainOptions(INTERNSHIP_TYPES) },
    { key: "pay", label: "Paid or unpaid", allLabel: "Paid and unpaid", options: PAY_OPTIONS },
    { key: "duration", label: "Duration", allLabel: "Any duration", options: DURATION_OPTIONS },
  ];

  return (
    <OpportunityBrowser
      kind="internship"
      eyebrow="Internships"
      title="Find an internship to learn on the job"
      intro="Internships that have been reviewed and published by the GBeyond Skills team. Each listing says clearly whether it is paid or unpaid. Expired and closed internships are not shown. Review the details yourself before you apply."
      searchPlaceholder="Search by title, company or skill"
      filters={filters}
      list={list}
      emptyMessage="We only list real, reviewed internships, so there is nothing to show yet. Check back soon, and keep building your skills in the meantime."
    />
  );
}