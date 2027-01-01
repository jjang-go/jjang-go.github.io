/**
 * URL helpers. ALL internal links and asset URLs must go through `withBase`
 * so the site works when deployed under a sub-path (BASE_PATH).
 * Safe to import from both server code and client <script> tags.
 */

const EXTERNAL_PATTERN = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i;

/** The configured base path, always with a leading and trailing slash, e.g. "/" or "/show-case/". */
export const BASE: string = normalizeBase(import.meta.env.BASE_URL);

function normalizeBase(value: string | undefined): string {
  const trimmed = (value ?? '/').replace(/^\/+|\/+$/g, '');
  return trimmed === '' ? '/' : `/${trimmed}/`;
}

/**
 * Prefixes a root-relative path with the configured base path.
 *
 *   withBase('/')                 -> '/show-case/'
 *   withBase('/projects/foo/')    -> '/show-case/projects/foo/'
 *   withBase('games/x/index.html')-> '/show-case/games/x/index.html'
 *
 * Absolute URLs (https:, mailto:, data:, //host), hash-only and query-only
 * references are returned unchanged. The trailing slash of `path` is preserved.
 */
export function withBase(path: string): string {
  if (EXTERNAL_PATTERN.test(path)) {
    return path;
  }
  return BASE + path.replace(/^\/+/, '');
}

/**
 * Removes the base path from a pathname, returning a root-relative path
 * that always starts with "/". Useful for active-link detection.
 */
export function stripBase(pathname: string): string {
  if (BASE !== '/' && (pathname + '/').startsWith(BASE)) {
    const rest = pathname.slice(BASE.length - 1);
    return rest === '' ? '/' : rest;
  }
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

/**
 * Resolves a path to an absolute URL on the deployed site (for canonical / Open Graph).
 * Accepts a root-relative path without the base ('/about/', '/og-default.png'),
 * a built asset URL that already starts with the base (e.g. `cover.src` from an
 * imported image), or an absolute URL (returned unchanged).
 */
export function absoluteUrl(path: string, site?: URL | string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) {
    return path;
  }
  const alreadyBased = BASE !== '/' && path.startsWith(BASE);
  return new URL(alreadyBased ? path : withBase(path), site ?? import.meta.env.SITE).href;
}

/** Route builders, so pages never hand-assemble URLs. */
export const routes = {
  home: (): string => withBase('/'),
  about: (): string => withBase('/about/'),
  category: (id: string): string => withBase(`/category/${id}/`),
  project: (slug: string): string => withBase(`/projects/${slug}/`),
  // Static pages under public/, published by the resume repository's CI.
  resume: (): string => withBase('/resume/'),
  portfolio: (): string => withBase('/portfolio/'),
} as const;
