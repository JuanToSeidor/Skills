/**
 * Every item of a Strapi REST list, page after page. Strapi answers 25 items by default
 * (100 at most per page), so a list fetched without paging silently loses the rest.
 * `url` is the list URL with its own query (filters, populate…), without pagination.
 */
export async function fetchAllPages<T = unknown>(url: string, init: RequestInit = {}): Promise<T[]> {
  const items: T[] = [];
  const separator = url.includes("?") ? "&" : "?";
  for (let page = 1; ; page++) {
    const res = await fetch(`${url}${separator}pagination[page]=${page}&pagination[pageSize]=100`, init);
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    const json = await res.json();
    items.push(...((json.data ?? []) as T[]));
    const pageCount: number = json.meta?.pagination?.pageCount ?? 1;
    // Stops on the last page, and at 50 pages as a guard against a malformed answer.
    if (page >= pageCount || page >= 50) return items;
  }
}
