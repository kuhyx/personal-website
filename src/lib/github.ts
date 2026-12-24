/**
 * GitHub projects feed.
 *
 * The showcase is intentionally driven by a single unauthenticated REST call so
 * it stays live without a token and without exhausting the 60-requests/hour per
 * IP limit — we never fan out to per-repo endpoints (languages, commits, ...).
 * That call names only a repo's main language; the others come from
 * `data/repo-languages.json`, which `pnpm sync:languages` writes.
 */

import repoLanguages from "../data/repo-languages.json";

const GITHUB_USER = "kuhyx";
const REPOS_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`;

// Curation on top of the default "non-archived, non-fork" rule: some archived
// repos are still worth showing (e.g. university/hackathon work referenced in
// the CV), and some non-archived ones are noise.
const ALWAYS_SHOW = new Set(["ARAI", "WUT_Computer_Science"]);
// ksiegowosc: kuhy, 2026-12-24, no Books on the public site.
const NEVER_SHOW = new Set(["testsAndMisc-archive", "ksiegowosc"]);


/** What went wrong fetching the feed, for tailored UI messages. */
export type GithubErrorKind = "rate-limit" | "http" | "network";

/** A typed failure from {@link fetchRepos}. */
export class GithubError extends Error {
  readonly kind: GithubErrorKind;

  constructor(kind: GithubErrorKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "GithubError";
    this.kind = kind;
  }
}

/** The repo fields we read from the GitHub REST response. */
interface GithubRepoRaw {
  readonly name: string;
  readonly description: string | null;
  readonly language: string | null;
  readonly stargazers_count: number;
  readonly pushed_at: string;
  readonly html_url: string;
  readonly homepage: string | null;
  readonly topics?: readonly string[];
  readonly archived: boolean;
  readonly fork: boolean;
}

/** A project ready to render in the showcase. */
export interface Project {
  readonly name: string;
  readonly description: string | null;
  /** Languages used, main one first. */
  readonly languages: readonly string[];
  readonly stars: number;
  readonly pushedAt: string;
  readonly url: string;
  readonly homepage: string | null;
  readonly topics: readonly string[];
}

function shouldShow(repo: GithubRepoRaw): boolean {
  if (NEVER_SHOW.has(repo.name)) {
    return false;
  }
  if (ALWAYS_SHOW.has(repo.name)) {
    return true;
  }
  return !repo.archived && !repo.fork;
}

const LANGUAGES: Readonly<Record<string, readonly string[]>> = repoLanguages;

/** The live main language first, then the others on file. */
function languagesOf({ name, language }: GithubRepoRaw): string[] {
  const known = LANGUAGES[name] ?? [];
  return language === null ? [...known] : [...new Set([language, ...known])];
}

function toProject(raw: GithubRepoRaw): Project {
  return {
    name: raw.name,
    // textgate: only GitHub's own description shows; a repo with none shows none.
    description: raw.description,
    languages: languagesOf(raw),
    stars: raw.stargazers_count,
    pushedAt: raw.pushed_at,
    url: raw.html_url,
    // A homepage of "" is treated as absent so the UI does not render a dead link.
    homepage: raw.homepage === "" ? null : raw.homepage,
    topics: raw.topics ?? [],
  };
}

/**
 * Fetch the public projects to showcase: non-archived, non-fork repositories,
 * most recently pushed first.
 *
 * @throws {GithubError} On network failure, rate limiting, or a bad response.
 */
export async function fetchRepos(): Promise<Project[]> {
  let response: Response;
  try {
    response = await fetch(REPOS_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
  } catch (cause) {
    throw new GithubError("network", "Could not reach GitHub.", { cause });
  }

  if (response.status === 403) {
    throw new GithubError(
      "rate-limit",
      "GitHub rate limit hit. Try again in a little while.",
    );
  }
  if (!response.ok) {
    throw new GithubError(
      "http",
      `GitHub returned ${response.status}.`,
    );
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new GithubError("http", "Unexpected response from GitHub.");
  }

  return (payload as GithubRepoRaw[]).filter(shouldShow).map(toProject);
}

/** On the page, not in this module: the inlined script and the lazy Christmas chunk each hold a copy of this file. */
const page = globalThis as { kuhyRepos?: Promise<Project[]> };

/**
 * The page's one {@link fetchRepos} call, for everything that draws projects:
 * a page load never asks GitHub more than once.
 */
export function sharedRepos(): Promise<Project[]> {
  page.kuhyRepos ??= fetchRepos();
  return page.kuhyRepos;
}
