// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Deployment target is configured through environment variables so the same
 * build can be served from a domain root or from a sub-path (GitHub Pages).
 *
 *   SITE_URL   absolute origin of the deployed site, e.g. https://user.github.io
 *   BASE_PATH  path the site is served under, e.g. /show-case
 */
const site = process.env.SITE_URL?.trim() || 'http://localhost:4321';

/** @param {string | undefined} value */
function normalizeBase(value) {
  const trimmed = (value ?? '').trim().replace(/^\/+|\/+$/g, '');
  return trimmed === '' ? '/' : `/${trimmed}/`;
}

const base = normalizeBase(process.env.BASE_PATH);

/**
 * Dev server only. Astro's dev server answers 403 to cross-site subresource
 * requests (Sec-Fetch-Site: cross-site). A game runs in a sandboxed iframe with
 * an opaque origin, so every file it loads (style.css, game.js, ...) counts as
 * cross-site and would be blocked. The files under public/games/ are plain
 * static assets that are published as-is, so the check is skipped for that
 * path prefix only. Static hosts such as GitHub Pages have no such check.
 *
 * @returns {import('vite').Plugin}
 */
function allowSandboxedGameAssets() {
  const prefix = `${base}games/`;
  /** @type {import('vite').Connect.NextHandleFunction} */
  const handle = (req, _res, next) => {
    if (req.url?.startsWith(prefix)) delete req.headers['sec-fetch-site'];
    next();
  };
  return {
    name: 'showcase:allow-sandboxed-game-assets',
    apply: 'serve',
    configureServer(server) {
      // Astro puts its Sec-Fetch check at the front of the stack, so this
      // handler has to be moved in front of it once all plugins have run.
      const moveToFront = () => {
        const stack = server.middlewares.stack;
        const index = stack.findIndex((layer) => layer.handle === handle);
        if (index !== -1) stack.splice(index, 1);
        stack.unshift({ route: '', handle });
      };
      server.httpServer?.once('listening', moveToFront);
      return moveToFront;
    },
  };
}

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  // The game player runs each game in a sandboxed iframe with an opaque origin
  // (Origin: null), so a game that loads its own files with fetch, XHR or ES
  // modules makes cross-origin requests. Applies to `astro dev` and
  // `astro preview` only; GitHub Pages already sends this header.
  server: {
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  markdown: {
    shikiConfig: {
      // Both themes are emitted as CSS variables (--shiki-light / --shiki-dark);
      // src/styles/global.css picks one according to the active site theme.
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    },
  },
  vite: {
    plugins: [allowSandboxedGameAssets()],
  },
  integrations: [sitemap()],
});
