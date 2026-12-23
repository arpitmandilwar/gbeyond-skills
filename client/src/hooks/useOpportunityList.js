import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const DEBOUNCE_MS = 350;

// Everything a Jobs or Internships list needs: search, filters, sorting and paging.
// The choices are kept in the web address (?search=react&workMode=Remote&page=2), so a refresh,
// the Back button and a shared link all show the same results.
//
// fetchList(params, signal) calls the API. filterKeys is the list of filter names (a constant
// defined outside the component, so it never changes between renders).
export default function useOpportunityList({ fetchList, filterKeys, pageSize }) {
  const [params, setParams] = useSearchParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error, invalid }
  const [locations, setLocations] = useState([]);

  const search = params.get("search") ?? "";
  const sort = params.get("sort") ?? "newest";
  const rawPage = Number(params.get("page"));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const filters = {};
  for (const key of filterKeys) filters[key] = params.get(key) ?? "";

  const [searchInput, setSearchInput] = useState(search);
  const appliedSearch = useRef(search);

  // Changes the address. A change to anything except the page also goes back to page 1.
  const update = useCallback(
    (changes, { push = false } = {}) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (!("page" in changes)) next.delete("page");
          return next;
        },
        { replace: !push }
      );
    },
    [setParams]
  );

  // Wait until the visitor stops typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim().replace(/\s+/g, " ");
      if (next !== search) {
        appliedSearch.current = next;
        update({ search: next });
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, search, update]);

  // If the address changed from outside (Back button, a link), show that search in the box.
  useEffect(() => {
    if (search !== appliedSearch.current) {
      appliedSearch.current = search;
      setSearchInput(search);
    }
  }, [search]);

  const queryString = params.toString();
  const requestKey = `${queryString}|${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();
    const current = new URLSearchParams(queryString);

    const apiParams = { limit: pageSize };
    for (const key of ["search", "sort", ...filterKeys]) {
      const value = current.get(key);
      if (value) apiParams[key] = value;
    }
    if (page > 1) apiParams.page = page;

    fetchList(apiParams, controller.signal)
      .then((data) => {
        if (data.filters?.locations) setLocations(data.filters.locations);
        setResult({ key: requestKey, data });
      })
      .catch((error) => {
        if (isCanceled(error)) return;
        setResult({ key: requestKey, error: describeApiError(error), invalid: error.response?.status === 400 });
      });

    return () => controller.abort();
  }, [queryString, requestKey, page, fetchList, filterKeys, pageSize]);

  const isCurrent = result !== null && result.key === requestKey;
  const hasFilters = searchInput.trim() !== "" || filterKeys.some((key) => filters[key] !== "");

  return {
    searchInput,
    setSearchInput,
    sort,
    filters,
    page,
    locations,
    data: result?.data,
    error: isCurrent ? result.error : undefined,
    invalid: isCurrent ? Boolean(result.invalid) : false,
    loading: !isCurrent,
    hasFilters,
    canReset: hasFilters || sort !== "newest",
    setFilter: (key, value) => update({ [key]: value }),
    setSort: (value) => update({ sort: value === "newest" ? "" : value }),
    setPage: (value) => {
      update({ page: value > 1 ? String(value) : "" }, { push: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    reset: () => {
      appliedSearch.current = "";
      setSearchInput("");
      setParams({}, { replace: true });
    },
    retry: () => setRetryCount((count) => count + 1),
  };
}