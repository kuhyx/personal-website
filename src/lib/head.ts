/**
 * The `<head>` contents of each prerendered page, written by
 * `layouts/base.astro` through `agent-head.ts`. Kept as plain tested
 * TypeScript so the layout only places the block, never decides it.
 */

import {
  SITE_DESCRIPTION,
  SITE_TITLE,
  absoluteUrl,
} from "./site";
import { LOGO_OG } from "./logo";
import { imageKey, publishedPosts, type Post } from "./posts";

/** Everything a single page needs to describe itself to a scraper. */
export interface PageMeta {
  readonly title: string;
  readonly description: string;
  /** Site-root-relative route, e.g. `/blog/hello-world`. */
  readonly path: string;
  /** Site-root-relative URL of the page's own image, or null: its card then shows the logo. */
  readonly image: string | null;
  /** ISO date for `article:published_time`, or null for non-articles. */
  readonly publishedAt: string | null;
}

/** Escape the five characters that can break out of an HTML attribute. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tag(attribute: "name" | "property", key: string, content: string): string {
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
}

/** The `<title>` and `<meta>` block for one page, as an HTML string. */
export function renderHead(meta: PageMeta): string {
  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    tag("name", "description", meta.description),
    tag("property", "og:type", meta.publishedAt === null ? "website" : "article"),
    tag("property", "og:title", meta.title),
    tag("property", "og:description", meta.description),
    // Absolute on purpose: card scrapers do not resolve OG URLs against the
    // page they were found on, so a relative one is silently dropped.
    tag("property", "og:url", absoluteUrl(meta.path)),
    tag("name", "twitter:card", "summary_large_image"),
    // A page with no image of its own shares the logo card.
    tag("property", "og:image", absoluteUrl(meta.image ?? LOGO_OG)),
  ];
  if (meta.publishedAt !== null) {
    lines.push(tag("property", "article:published_time", meta.publishedAt));
  }
  lines.push(`<link rel="canonical" href="${escapeHtml(absoluteUrl(meta.path))}" />`);
  return lines.join("\n    ");
}

/** Page metadata for a single post. */
export function postMeta(post: Post): PageMeta {
  return {
    title: `${post.meta.title} — ${SITE_TITLE}`,
    description: post.meta.summary,
    path: `/blog/${post.slug}`,
    // imageKey rather than a second ./-stripping rule here: two copies of that
    // normalisation is how a cover silently stops resolving.
    image:
      post.meta.cover === null
        ? null
        : (post.images.get(imageKey(post.meta.cover)) ?? null),
    publishedAt: post.meta.date,
  };
}

/** Page metadata for any prerendered route, post or not. */
export function metaForPath(path: string): PageMeta {
  if (path === "/blog") {
    return {
      title: `Blog — ${SITE_TITLE}`,
      description: "Notes on the things I build.",
      path,
      image: null,
      publishedAt: null,
    };
  }
  if (path === "/apps") {
    return {
      title: `Apps — ${SITE_TITLE}`,
      description: "The things I build, running in your browser. Your data stays on your device.",
      path,
      image: null,
      publishedAt: null,
    };
  }
  const post = publishedPosts.find((entry) => `/blog/${entry.slug}` === path);
  if (post !== undefined) {
    return postMeta(post);
  }
  return {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
    image: null,
    publishedAt: null,
  };
}

/** Every route the prerender step should emit an HTML file for. */
export function prerenderRoutes(): string[] {
  return ["/", "/apps", "/blog", ...publishedPosts.map((post) => `/blog/${post.slug}`)];
}
