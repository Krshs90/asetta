import { useEffect, useState } from "react";
import { getFromLocalStorage, setToLocalStorage } from "../../../utils/localStorage";

/** The assessments table's filter, kept in localStorage. */
export function useTableSettings() {
  const [filter, setFilter] = useState<string>(() =>
    getFromLocalStorage<string>("assessmentFilter", "all"),
  );

  useEffect(() => {
    setToLocalStorage("assessmentFilter", filter);
  }, [filter]);

  return { filter, setFilter };
}
