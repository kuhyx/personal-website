import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchRepos, GithubError, sharedRepos } from "./github";

vi.mock("../data/repo-languages.json", () => ({ default: { "screen-locker": ["Shell", "Python", "Dart"] } }));

interface FetchResultOptions {
  readonly ok?: boolean;
  readonly status?: number;
  readonly json?: unknown;
}

function mockFetch(options: FetchResultOptions): void {
  const { ok = true, status = 200, json = [] } = options;
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve({ ok, status, json: () => Promise.resolve(json) } as Response)),
  );
}

function rawRepo(overrides: Record<string, unknown> = {}): unknown {
  return {
    name: "screen-locker",
    description: "Locks the screen for workouts.",
    language: "Python",
    stargazers_count: 3,
    pushed_at: "2026-06-01T00:00:00Z",
    html_url: "https://github.com/kuhyx/screen-locker",
    homepage: "",
    topics: ["python"],
    archived: false,
    fork: false,
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchRepos", () => {
  it("maps repositories to projects, live main language before the ones on file", async () => {
    mockFetch({ json: [rawRepo()] });
    const projects = await fetchRepos();
    expect(projects).toEqual([
      {
        name: "screen-locker",
        description: "Locks the screen for workouts.",
        languages: ["Python", "Shell", "Dart"],
        stars: 3,
        pushedAt: "2026-06-01T00:00:00Z",
        url: "https://github.com/kuhyx/screen-locker",
        homepage: null,
        topics: ["python"],
      },
    ]);
  });

  it("shows just the main language of a repo that is not on file, or none", async () => {
    mockFetch({ json: [rawRepo({ name: "new" }), rawRepo({ name: "empty", language: null })] });
    expect((await fetchRepos()).map(({ languages }) => languages)).toEqual([["Python"], []]);
  });

  it("uses the file alone when GitHub names no main language", async () => {
    mockFetch({ json: [rawRepo({ language: null })] });
    expect((await fetchRepos())[0]?.languages).toEqual(["Shell", "Python", "Dart"]);
  });

  it("keeps a real homepage and defaults missing topics", async () => {
    mockFetch({
      json: [rawRepo({ homepage: "https://kuhy.duckdns.org", topics: undefined })],
    });
    const [project] = await fetchRepos();
    expect(project?.homepage).toBe("https://kuhy.duckdns.org");
    expect(project?.topics).toEqual([]);
  });

  it("drops archived and forked repositories", async () => {
    mockFetch({
      json: [
        rawRepo({ name: "active" }),
        rawRepo({ name: "old", archived: true }),
        rawRepo({ name: "mirror", fork: true }),
      ],
    });
    const names = (await fetchRepos()).map((p) => p.name);
    expect(names).toEqual(["active"]);
  });

  it("force-includes curated repos even when archived", async () => {
    mockFetch({
      json: [
        rawRepo({ name: "ARAI", archived: true }),
        rawRepo({ name: "WUT_Computer_Science", archived: true }),
      ],
    });
    const names = (await fetchRepos()).map((p) => p.name);
    expect(names).toEqual(["ARAI", "WUT_Computer_Science"]);
  });

  it("excludes blocklisted repos even when not archived", async () => {
    mockFetch({ json: [rawRepo({ name: "testsAndMisc-archive" }), rawRepo({ name: "ksiegowosc" })] });
    expect(await fetchRepos()).toEqual([]);
  });

  it("leaves a repo with no GitHub description without one", async () => {
    mockFetch({ json: [rawRepo({ name: "testsAndMisc", description: null })] });
    const projects = await fetchRepos();
    expect(projects[0]?.description).toBeNull();
  });

  it("returns an empty list when the feed is empty", async () => {
    mockFetch({ json: [] });
    expect(await fetchRepos()).toEqual([]);
  });

  it("throws a rate-limit error on HTTP 403", async () => {
    mockFetch({ ok: false, status: 403 });
    await expect(fetchRepos()).rejects.toMatchObject({ kind: "rate-limit" });
  });

  it("throws an http error on other bad statuses", async () => {
    mockFetch({ ok: false, status: 500 });
    await expect(fetchRepos()).rejects.toMatchObject({ kind: "http" });
  });

  it("throws an http error when the payload is not an array", async () => {
    mockFetch({ json: { message: "nope" } });
    await expect(fetchRepos()).rejects.toMatchObject({ kind: "http" });
  });

  it("throws a network error when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    await expect(fetchRepos()).rejects.toMatchObject({ kind: "network" });
  });

  it("exposes the kind on GithubError instances", () => {
    const error = new GithubError("network", "boom");
    expect(error).toBeInstanceOf(Error);
    expect(error.kind).toBe("network");
    expect(error.name).toBe("GithubError");
  });
});

describe("sharedRepos", () => {
  it("asks GitHub once, however many repos there are and parts of the page want them", async () => {
    mockFetch({ json: [rawRepo(), rawRepo({ name: "second" }), rawRepo({ name: "third" })] });
    const [first, second] = await Promise.all([sharedRepos(), sharedRepos()]);
    expect(second).toBe(first);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
