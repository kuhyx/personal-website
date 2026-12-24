/**
 * Every page fits in the first answer of the server.
 *
 * A server that knows nothing about a connection sends 10 packets, about
 * 14 KB, and then waits a full round trip for the browser. So each page is one
 * file under that size that holds all it needs to draw and to run: Astro
 * inlines the styles (`inlineStylesheets: "always"`), this step inlines the
 * scripts, drops the shared control rules a page cannot use, and the build
 * fails when a page grows over the budget.
 * A post over it only warns.
 *
 * What stays outside is what no visitor waits for: tab icons, and chunks that
 * load only after a trigger (Christmas, the hidden menu).
 */

import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import type { AstroIntegration } from "astro";
import { build, type Plugin, type Rolldown } from "vite";
import { usedCss } from "./used-css";

/** Ten packets of 1,448 bytes, less the response headers, HTTP/2 frames and TLS records. */
const BUDGET = 14_000;

const COMPRESSED = new Set([".css", ".html", ".js", ".json", ".md", ".svg", ".txt", ".xml"]);
const SCRIPT = /<script type="module" src="\/_astro\/([^"]+)"><\/script>/g;
const LAZY = /<template id="([^"]+)" data-lazy[^>]*>(.*?)<\/template>/gs;
const ENTRY = "\0page-scripts";
const STYLE = /(<style>)(.*?)(<\/style>)/gs;
/** What Vite wraps around every `import()` it bundles. */
const VITE_HELPER = "\0vite/preload-helper.js";

function brotli(text: string | Buffer): Buffer {
  const raw = Buffer.from(text);
  return brotliCompressSync(raw, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length },
  });
}

/** Vector paths rounded to whole units: at most 0.03 px off for a 512-unit logo drawn at 32 px. */
export function coarsePaths(text: string): string {
  return text.replace(/M\d+(?:\.\d+)? \d[\d. LMCZ]*/g, (path) =>
    path.replace(/\d+\.\d+/g, (number) => String(Math.round(Number(number)))),
  );
}

/** Vite plugin: the shared credit draws its logo at 32 px, so it needs no hundredths. */
export function coarseCreditLogo(): Plugin {
  return {
    name: "coarse-credit-logo",
    transform(code, id) {
      if (!id.split("?")[0]?.endsWith("/credit-data.js")) return null;
      return { code: coarsePaths(code.replace(/"\s*\+\s*"/g, "")), map: null };
    },
  };
}

/** One script from the built chunks a page loads. Lazy chunks stay files. */
async function bundle(assets: string, files: readonly string[]): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      target: "esnext",
      modulePreload: false,
      rolldownOptions: { input: ENTRY, output: { format: "es" } },
    },
    plugins: [
      {
        name: "page-scripts",
        enforce: "pre",
        resolveId(source, _importer, options) {
          if (source === ENTRY || source === VITE_HELPER) return source;
          const name = basename(source);
          if (options.kind === "dynamic-import") return { id: `/_astro/${name}`, external: "absolute" };
          return join(assets, name);
        },
        load(id) {
          if (id === ENTRY) return files.map((file) => `import "./${file}";`).join("\n");
          if (id === VITE_HELPER) return "export const __vitePreload = (chunk) => chunk();";
          const code = readFileSync(id, "utf8");
          // Vite's helper preloads a lazy chunk's own imports: 1 KB to save
          // nothing here, as no lazy chunk has a stylesheet of its own.
          const name = basename(id).startsWith("preload-helper") ? /export\s*\{\s*\w+ as (\w+)\s*\}/.exec(code)?.[1] : undefined;
          return name === undefined ? code : `const load = (chunk) => chunk();\nexport { load as ${name} };`;
        },
      },
    ],
  });
  const { output } = (Array.isArray(result) ? result[0] : result) as Rolldown.RolldownOutput;
  if (output.length !== 1) throw new Error(`one-response: ${String(output.length)} chunks for ${files.join(", ")}`);
  return output[0].code.trim().replaceAll("</script", "<\\/script");
}

function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

/**
 * A page script runs from inside its page. A lazy chunk that imports the file
 * it was built into would load that file too, and run the script twice.
 */
function assertRunsOnce(assets: string, scripts: ReadonlySet<string>): void {
  for (const file of filesIn(assets).filter((name) => name.endsWith(".js") && !scripts.has(basename(name)))) {
    for (const [, from] of readFileSync(file, "utf8").matchAll(/\bfrom\s*["']\.\/([^"']+)["']/g)) {
      if (from !== undefined && scripts.has(from)) {
        throw new Error(`${basename(file)} would run ${from} a second time: give what they share its own chunk (astro.config.mjs)`);
      }
    }
  }
}

/** What a page weighs on the wire. */
interface PageSize {
  readonly page: string;
  readonly bytes: number;
}

/** A blog post, not the list of them. */
function isPost({ page }: PageSize): boolean {
  return /^\/?blog\/[^/]+\/index\.html$/.test(page);
}

/** The sheet whose unused rules a page does not carry. */
const SHARED = join(dirname(fileURLToPath(import.meta.url)), "../node_modules/@kuhyx/web-ui/dist/components.css");

/** Rewrites the pages of a finished build in `dist`, and packs every text file. */
export async function onePerPage(dist: string): Promise<PageSize[]> {
  const assets = join(dist, "_astro");
  const bundles = new Map<string, string>();
  const scripts = new Set<string>();
  const sizes: PageSize[] = [];
  const shared = readFileSync(SHARED, "utf8");
  // What any page may load later counts as used on every page.
  const later = filesIn(dist)
    .filter((file) => file.endsWith(".js"))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  for (const page of filesIn(dist).filter((file) => file.endsWith(".html"))) {
    let html = readFileSync(page, "utf8");
    const files = [...html.matchAll(SCRIPT)].map((match) => match[1] ?? "");
    if (files.length > 0) {
      for (const file of files) scripts.add(file);
      const key = files.join();
      const code = bundles.get(key) ?? (await bundle(assets, files));
      bundles.set(key, code);
      html = html.replace(SCRIPT, "").replace("</body>", () => `<script type="module">${code}</script></body>`);
    }
    // Read before the lazy parts leave the page: they are drawn with its style.
    const markup = html.replace(STYLE, "");
    html = html.replace(LAZY, (_all, id: string, content: string) => {
      const hash = createHash("sha256").update(content).digest("hex").slice(0, 8);
      const name = `${id}.${hash}.txt`;
      writeFileSync(join(assets, name), content);
      return `<template id="${id}" data-lazy="/_astro/${name}"></template>`;
    });
    const code = `${later}\n${[...markup.matchAll(/<script[^>]*>(.*?)<\/script>/gs)].map((match) => match[1]).join("\n")}`;
    html = html.replace(STYLE, (_all, open: string, css: string, close: string) => open + usedCss(css, { markup, code, shared }) + close);
    writeFileSync(page, html);
    sizes.push({ page: page.slice(dist.length), bytes: brotli(html).length });
  }
  assertRunsOnce(assets, scripts);
  for (const file of filesIn(dist).filter((name) => COMPRESSED.has(extname(name)))) {
    const raw = readFileSync(file);
    writeFileSync(`${file}.br`, brotli(raw));
    writeFileSync(`${file}.gz`, gzipSync(raw, { level: 9 }));
  }
  return sizes;
}

/** The Astro integration: runs the step, and holds every page to {@link BUDGET}. */
export function oneResponse(): AstroIntegration {
  return {
    name: "one-response",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const sizes = await onePerPage(fileURLToPath(dir));
        for (const { page, bytes } of sizes) logger.info(`${page} ${String(bytes)} of ${String(BUDGET)} bytes`);
        const over = sizes.filter(({ bytes }) => bytes > BUDGET);
        // A long post still goes out: its words are the point of it.
        for (const { page } of over.filter(isPost)) logger.warn(`${page} needs a second round trip`);
        const broken = over.filter((size) => !isPost(size)).map(({ page }) => page);
        if (broken.length > 0) throw new Error(`over the first-response budget: ${broken.join(", ")}`);
      },
    },
  };
}
