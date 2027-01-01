import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, type CategoryId } from '../data/categories';

export type Project = CollectionEntry<'projects'>;

export interface TagCount {
  tag: string;
  count: number;
}

const koCollator = new Intl.Collator('ko');

const koDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

/**
 * All visible projects, newest first (ties broken by title).
 * Drafts are excluded in production builds and included in dev.
 */
export async function getAllProjects(): Promise<Project[]> {
  const entries = await getCollection('projects', ({ data }) =>
    import.meta.env.PROD ? !data.draft : true,
  );
  return entries.sort(
    (a, b) =>
      b.data.date.getTime() - a.data.date.getTime() ||
      koCollator.compare(a.data.title, b.data.title),
  );
}

/** Projects marked `featured: true`, newest first. */
export async function getFeatured(): Promise<Project[]> {
  const projects = await getAllProjects();
  return projects.filter((project) => project.data.featured);
}

/** Projects in one category, newest first. Returns [] for an empty category. */
export async function getByCategory(id: CategoryId): Promise<Project[]> {
  const projects = await getAllProjects();
  return projects.filter((project) => project.data.category === id);
}

/** Number of visible projects per category; every category id is present (0 when empty). */
export async function getCategoryCounts(): Promise<Record<CategoryId, number>> {
  const projects = await getAllProjects();
  const counts = Object.fromEntries(CATEGORIES.map((category) => [category.id, 0])) as Record<
    CategoryId,
    number
  >;
  for (const project of projects) {
    counts[project.data.category] += 1;
  }
  return counts;
}

/** Unique tags across visible projects with usage counts, most used first, then alphabetical. */
export async function getAllTags(): Promise<TagCount[]> {
  const projects = await getAllProjects();
  const counts = new Map<string, number>();
  for (const project of projects) {
    for (const tag of new Set(project.data.tags)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || koCollator.compare(a.tag, b.tag));
}

/** Formats a date in Korean, e.g. "2026년 12월 30일". Uses UTC so frontmatter dates never shift. */
export function formatDate(date: Date): string {
  return koDateFormatter.format(date);
}

/** ISO calendar date for <time datetime>, e.g. "2026-12-30". */
export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
