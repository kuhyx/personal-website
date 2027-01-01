// Curation on top of the default "non-archived, non-fork" rule: some archived
// repos are still worth showing (e.g. university/hackathon work referenced in
// the CV), and some non-archived ones are noise. The page and
// scripts/sync-languages.ts both read this; it imports nothing, so node can too.
export const ALWAYS_SHOW: ReadonlySet<string> = new Set(["ARAI", "WUT_Computer_Science"]);
// ksiegowosc: kuhy, 2026-12-24, no Books on the public site.
export const NEVER_SHOW: ReadonlySet<string> = new Set(["testsAndMisc-archive", "ksiegowosc"]);
