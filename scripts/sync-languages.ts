/**
 * sync-languages.ts — write every public repo's languages (most code first, at
 * most six, as a card shows) to src/data/repo-languages.json.
 *
 * The site makes one GitHub request per page load, and that answer names only a
 * repo's main language. The rest comes from this file. A repo that is not in it
 * yet still shows its main language, so a stale file costs a few tags at most.
 *
 * Run: pnpm sync:languages   (one GraphQL query; needs a logged-in `gh`.)
 */

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "../src/data/repo-languages.json");
// privacy: PUBLIC matters: `gh` can see private repos, and this file is served.
const QUERY = `query($endCursor: String) {
  user(login: "kuhyx") {
    repositories(first: 100, after: $endCursor, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: {field: NAME, direction: ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes { name languages(first: 6, orderBy: {field: SIZE, direction: DESC}) { nodes { name } } }
    }
  }
}`;
const ROWS = ".data.user.repositories.nodes[] | [.name, [.languages.nodes[].name]]";

const lines = execFileSync("gh", ["api", "graphql", "--paginate", "-f", `query=${QUERY}`, "--jq", ROWS], {
  encoding: "utf8",
}).trim().split("\n");
const rows = lines.map((line) => JSON.parse(line) as [string, string[]]);
const body = rows.map(([name, languages]) => `  ${JSON.stringify(name)}: ${JSON.stringify(languages)}`).join(",\n");
writeFileSync(OUT, `{\n${body}\n}\n`);
console.log(`${String(rows.length)} repos -> ${OUT}`);
