// Paging through a bundle on the map (D-027): fold the user's threads away and draw the next
// use cases through the selected brick, as many as fit, then "+N more" for the next page.

export interface Page {
  /** First and last (exclusive) index into the bundled list. */
  start: number;
  end: number;
  /** Bundled use cases after this page that we can draw (fetched). */
  remaining: number;
  /** All bundled use cases after this page, including any beyond what was fetched. */
  remainingTotal: number;
  pages: number;
}

/**
 * @param fetched  bundled use cases available to draw
 * @param total    bundled use cases in the catalog (may exceed `fetched`)
 * @param perPage  threads that fit (the map leaves a row for the next "+N more")
 */
export function pageOf(fetched: number, total: number, perPage: number, page: number): Page {
  const per = Math.max(1, perPage);
  const pages = Math.max(1, Math.ceil(fetched / per));
  const p = Math.min(Math.max(0, page), pages - 1);
  const start = p * per;
  const end = Math.min(fetched, start + per);
  return { start, end, remaining: fetched - end, remainingTotal: Math.max(0, total - end), pages };
}
