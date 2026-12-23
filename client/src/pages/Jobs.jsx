import OpportunityBrowser from "../components/OpportunityBrowser.jsx";
import useOpportunityList from "../hooks/useOpportunityList.js";
import { listJobs } from "../services/jobService.js";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES } from "../utils/jobForm.js";
import { plainOptions } from "../utils/opportunity.js";

const FILTER_KEYS = ["location", "workMode", "employmentType", "experienceLevel"];
const PAGE_SIZE = 9;

export default function Jobs() {
  const list = useOpportunityList({ fetchList: listJobs, filterKeys: FILTER_KEYS, pageSize: PAGE_SIZE });

  const filters = [
    { key: "location", label: "Location", allLabel: "All locations", options: plainOptions(list.locations) },
    { key: "workMode", label: "Work mode", allLabel: "All work modes", options: plainOptions(WORK_MODES) },
    { key: "employmentType", label: "Job type", allLabel: "All job types", options: plainOptions(EMPLOYMENT_TYPES) },
    { key: "experienceLevel", label: "Experience", allLabel: "All levels", options: plainOptions(EXPERIENCE_LEVELS) },
  ];

  return (
    <OpportunityBrowser
      kind="job"
      eyebrow="Jobs"
      title="Find your next opportunity"
      intro="Openings that have been reviewed and published by the GBeyond Skills team. Expired and closed jobs are not shown."
      searchPlaceholder="Search by job title, company or skill"
      filters={filters}
      list={list}
      emptyMessage="We only list real, reviewed openings, so there is nothing to show yet. Check back soon, and keep building your skills in the meantime."
    />
  );
}