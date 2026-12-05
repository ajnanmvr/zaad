import { useState } from "react";

import { TPagination } from "@/types/types";

/**
 * Turns a page-by-page response into a growing list for "Load More" UIs.
 * Page 1 replaces everything (first load, search/sort/filter change, page-size change);
 * later pages are appended, skipping rows that are already loaded.
 *
 * `rows` must keep a stable identity between renders until a new response arrives
 * (react-query's `data.data` does).
 */
export function useAccumulatedRows<T extends { id: string | number }>(
  rows: T[] | null | undefined,
  pagination: TPagination | undefined,
): T[] {
  const [state, setState] = useState<{ source: T[] | null | undefined; rows: T[] }>({
    source: null,
    rows: [],
  });

  // Derive during render (not in an effect) so a new response never flashes the old list.
  if (rows && pagination && state.source !== rows) {
    let next = rows;
    if (pagination.page > 1) {
      const seen = new Set(state.rows.map((row) => String(row.id)));
      next = [...state.rows, ...rows.filter((row) => !seen.has(String(row.id)))];
    }
    setState({ source: rows, rows: next });
    return next;
  }

  return state.rows;
}
