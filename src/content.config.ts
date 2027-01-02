import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORY_IDS } from './data/categories';

/**
 * `projects` collection.
 * One folder per project: src/content/projects/<slug>/index.md
 * The folder name is the entry id and the URL slug.
 */
/** Only web links: z.url() alone would also accept javascript: and data: URLs. */
const webUrl = z.url({ protocol: /^https?$/, error: 'must be an http(s) URL' });

/** Games are served from public/games/<slug>/, never from another site. */
const PLAY_SRC_PATTERN = /^\/games\/[a-z0-9][a-z0-9-]*\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.html$/;

const projects = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: './src/content/projects',
    // "<slug>/index.md" -> "<slug>"
    generateId: ({ entry }) => entry.split('/')[0] ?? entry,
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        /** One or two sentences shown on cards and as the meta description. */
        summary: z.string().min(1),
        category: z.enum(CATEGORY_IDS),
        tags: z.array(z.string()).default([]),
        date: z.coerce.date(),
        featured: z.boolean().default(false),
        /** Drafts are excluded from production builds. */
        draft: z.boolean().default(false),
        /** Co-located cover image, e.g. ./cover.svg or ./cover.png */
        cover: image(),
        screenshots: z
          .array(
            z.object({
              src: image(),
              caption: z.string().optional(),
            }),
          )
          .default([]),
        github: webUrl.optional(),
        /** External live link. */
        demo: webUrl.optional(),
        /** Technologies the project is built with, e.g. ["Go", "React"]. Shown on the detail page. */
        stack: z.array(z.string()).default([]),
        /** e.g. ["Claude Code"] */
        aiTools: z.array(z.string()).default([]),
        /** Playable HTML5 bundle served from public/, e.g. "/games/my-game/index.html" */
        play: z
          .object({
            src: z.string().regex(PLAY_SRC_PATTERN, {
              error: 'play.src must be a path like "/games/<slug>/index.html" under public/',
            }),
            aspect: z.string().default('16 / 9'),
            /** Korean description of the controls. */
            controls: z.string().optional(),
            /** Whether the game is playable with touch input. */
            touch: z.boolean().default(false),
          })
          .optional(),
      })
      .refine((data) => data.category !== 'game' || data.play !== undefined, {
        message: "category 'game' requires the `play` field",
        path: ['play'],
      }),
});

export const collections = { projects };
