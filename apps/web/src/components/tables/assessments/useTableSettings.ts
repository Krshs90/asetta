import { useEffect, useState } from "react";
import { getFromLocalStorage, setToLocalStorage } from "../../../utils/localStorage";

/** The assessments table's filter and sort, kept in localStorage. */
export function useTableSettings() {
  const [filter, setFilter] = useState<string>(() =>
    getFromLocalStorage<string>("assessmentFilter", "all"),
  );
  const [sort, setSort] = useState<string>(() =>
    getFromLocalStorage<string>("assessmentSort", "due"),
  );

  useEffect(() => {
    setToLocalStorage("assessmentFilter", filter);
  }, [filter]);

  useEffect(() => {
    setToLocalStorage("assessmentSort", sort);
  }, [sort]);

  return { filter, setFilter, sort, setSort };
}
