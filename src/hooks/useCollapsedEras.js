import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "mct_collapsed_eras";

const load = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
};

// Which eras are folded shut. Remembered between visits.
export default function useCollapsedEras() {
  const [collapsed, setCollapsed] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...collapsed]));
    } catch {
      /* storage unavailable: state still works for this visit */
    }
  }, [collapsed]);

  const isCollapsed = useCallback((era) => collapsed.has(era), [collapsed]);

  const toggle = useCallback((era) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(era) ? next.delete(era) : next.add(era);
      return next;
    });
  }, []);

  const expand = useCallback((era) => {
    setCollapsed((prev) => {
      if (!prev.has(era)) return prev;
      const next = new Set(prev);
      next.delete(era);
      return next;
    });
  }, []);

  const setAll = useCallback((eras, shouldCollapse) => {
    setCollapsed(shouldCollapse ? new Set(eras) : new Set());
  }, []);

  return { isCollapsed, toggle, expand, setAll, collapsedCount: collapsed.size };
}
