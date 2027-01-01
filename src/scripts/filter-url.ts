/**
 * Query-string contract for the home page project filter.
 * Shared by server-rendered links (cards, detail pages) and the client filter script.
 */
import { routes } from '../lib/paths';

export const FILTER_PARAMS = {
  category: 'category',
  tag: 'tag',
  query: 'q',
} as const;

/** Anchor id of the filterable project list on the home page. */
export const PROJECTS_ANCHOR = 'projects';

/** Link to the home page with a tag filter applied, e.g. "/show-case/?tag=canvas#projects". */
export function tagHref(tag: string): string {
  const params = new URLSearchParams({ [FILTER_PARAMS.tag]: tag });
  return `${routes.home()}?${params.toString()}#${PROJECTS_ANCHOR}`;
}

/** Link to the home page with a category filter applied. */
export function categoryFilterHref(id: string): string {
  const params = new URLSearchParams({ [FILTER_PARAMS.category]: id });
  return `${routes.home()}?${params.toString()}#${PROJECTS_ANCHOR}`;
}

/** Normalizes text for case-insensitive search (used for both the index and the query). */
export function normalizeSearchText(value: string): string {
  return value.normalize('NFC').toLocaleLowerCase('ko').replace(/\s+/g, ' ').trim();
}
