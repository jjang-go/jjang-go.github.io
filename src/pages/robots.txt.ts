import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/paths';

/**
 * Generated instead of a static file so the Sitemap line follows SITE_URL and BASE_PATH.
 * Crawlers only read robots.txt at a domain root; under a sub-path (project pages on
 * github.io) this file is harmless and the sitemap can be submitted directly instead.
 */
export const GET: APIRoute = ({ site }) => {
  const sitemap = absoluteUrl('/sitemap-index.xml', site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
