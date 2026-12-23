import { Link, useLocation } from "react-router-dom";
import DiscoverNav from "./DiscoverNav.jsx";
import EmptyState from "./EmptyState.jsx";
import FilterSelect from "./FilterSelect.jsx";
import ListingCard from "./ListingCard.jsx";
import Pagination from "./Pagination.jsx";
import SearchInput from "./SearchInput.jsx";
import SortSelect from "./SortSelect.jsx";
import StatusMessage from "./StatusMessage.jsx";
import { SORT_OPTIONS } from "../utils/opportunity.js";

const labelOf = (options, value) => options.find((option) => option.value === value)?.label ?? "";
const valueOf = (options, label) => options.find((option) => option.label === label)?.value ?? "";

// The page for browsing opportunities: search, filters, sorting, cards and paging.
// Jobs and Internships both use it, so they always look and behave the same.
//   kind: "job" | "internship"       list: the object returned by useOpportunityList
//   filters: [{ key, label, allLabel, options: [{ label, value }] }]
export default function OpportunityBrowser({ kind, eyebrow, title, intro, searchPlaceholder, filters, list, emptyMessage }) {
  const location = useLocation();
  const noun = kind === "job" ? "job" : "internship";
  const nouns = `${noun}s`;
  const items = list.data?.[nouns] ?? [];
  const total = list.data?.pagination.total ?? 0;

  let statusText = `Loading ${nouns}...`;
  if (list.error) statusText = "";
  else if (list.data && list.loading) statusText = "Updating results...";
  else if (list.data) statusText = total === 0 ? `No ${nouns} found` : `${total} ${total === 1 ? noun : nouns} found`;

  return (
    <section className="section">
      <div className="container-page">
        <DiscoverNav />
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-slate-600">{intro}</p>

        <div className="mt-8 space-y-4">
          <SearchInput
            id={`${noun}-search`}
            label="Search"
            value={list.searchInput}
            onChange={list.setSearchInput}
            placeholder={searchPlaceholder}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filters.map((filter) => (
              <FilterSelect
                key={filter.key}
                id={`${noun}-filter-${filter.key}`}
                label={filter.label}
                value={labelOf(filter.options, list.filters[filter.key])}
                onChange={(label) => list.setFilter(filter.key, valueOf(filter.options, label))}
                options={filter.options.map((option) => option.label)}
                allLabel={filter.allLabel}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-slate-600">
              {statusText}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <SortSelect id={`${noun}-sort`} value={list.sort} onChange={list.setSort} options={SORT_OPTIONS} />
              {list.canReset && (
                <button type="button" onClick={list.reset} className="btn-secondary">
                  Reset filters
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          {list.error ? (
            <div className="space-y-4">
              <StatusMessage variant="error" title={`We could not load the ${nouns}`}>
                {list.error}
              </StatusMessage>
              <div className="flex flex-wrap gap-3">
                {list.invalid ? (
                  <button type="button" onClick={list.reset} className="btn-primary">
                    Reset filters
                  </button>
                ) : (
                  <button type="button" onClick={list.retry} className="btn-primary">
                    Try again
                  </button>
                )}
              </div>
            </div>
          ) : !list.data ? (
            <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
              <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
              Loading {nouns}...
            </div>
          ) : items.length > 0 ? (
            <ul aria-busy={list.loading} className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${list.loading ? "opacity-60" : ""}`}>
              {items.map((item) => (
                <ListingCard key={item.slug} kind={kind} item={item} from={location.pathname + location.search} />
              ))}
            </ul>
          ) : total > 0 ? (
            <EmptyState title={`No ${nouns} on this page`} message={`Go back to the first page to see the ${nouns}.`}>
              <button type="button" onClick={() => list.setPage(1)} className="btn-primary">
                Back to the first page
              </button>
            </EmptyState>
          ) : list.canReset ? (
            <EmptyState title={`No ${nouns} match your search`} message="Try different words, or remove some filters.">
              <button type="button" onClick={list.reset} className="btn-primary">
                Reset filters
              </button>
            </EmptyState>
          ) : (
            <EmptyState title={`No ${nouns} are published right now`} message={emptyMessage}>
              <Link to="/courses" className="btn-primary">
                Explore Courses
              </Link>
            </EmptyState>
          )}
        </div>

        {list.data && !list.error && (
          <Pagination page={list.data.pagination.page} totalPages={list.data.pagination.totalPages} onChange={list.setPage} disabled={list.loading} />
        )}
      </div>
    </section>
  );
}