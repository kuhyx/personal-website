// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { coarsePaths, onePerPage } from "../scripts/one-response";

let dist = "";

beforeEach(() => {
  dist = mkdtempSync(join(tmpdir(), "one-response-"));
  mkdirSync(join(dist, "_astro"));
});

afterEach(() => {
  rmSync(dist, { recursive: true });
});

function put(name: string, text: string): void {
  writeFileSync(join(dist, name), text);
}

function read(name: string): string {
  return readFileSync(join(dist, name), "utf8");
}

describe("the one-response build step", () => {
  it("puts a page's scripts in the page, without what they do not use", async () => {
    put("_astro/shared.js", 'const used = "used-glyph", spare = "spare-glyph"; export { used as a, spare as b };');
    put("_astro/page.js", 'import { a } from "./shared.js"; document.title = a; import("./lazy.js");');
    put("_astro/lazy.js", 'document.title = "lazy-chunk";');
    put("index.html", '<body><script type="module" src="/_astro/page.js"></script><p>hi</p></body>');

    const sizes = await onePerPage(dist);

    const html = read("index.html");
    expect(html).toContain("used-glyph");
    expect(html).not.toContain("spare-glyph");
    expect(html).not.toContain("lazy-chunk");
    expect(html).not.toContain("src=");
    expect(html).toMatch(/import\([`"']\/_astro\/lazy\.js[`"']\)/);
    expect(html).toMatch(/^<body><p>hi<\/p><script type="module">.*<\/script><\/body>$/s);
    expect(sizes).toEqual([{ page: "/index.html", bytes: readFileSync(join(dist, "index.html.br")).length }]);
  });

  it("refuses a lazy chunk that would run a page script again", async () => {
    put("_astro/page.js", 'export const a = 1; document.title = "ran"; import("./lazy.js");');
    put("_astro/lazy.js", 'import { a } from "./page.js"; document.title = a;');
    put("index.html", '<body><script type="module" src="/_astro/page.js"></script></body>');

    await expect(onePerPage(dist)).rejects.toThrow("lazy.js would run page.js a second time");
  });

  it("moves a lazy template to a file of its own", async () => {
    put("index.html", '<body><template id="menu" data-lazy><b>menu</b></template></body>');

    await onePerPage(dist);

    const file = readdirSync(join(dist, "_astro")).find((name) => name.endsWith(".txt")) ?? "";
    expect(read(`_astro/${file}`)).toBe("<b>menu</b>");
    expect(read("index.html")).toBe(`<body><template id="menu" data-lazy="/_astro/${file}"></template></body>`);
  });

  it("writes both packed copies of every text file, and none of an image", async () => {
    put("robots.txt", "User-agent: *");
    put("card.png", "png");

    await onePerPage(dist);

    expect(brotliDecompressSync(readFileSync(join(dist, "robots.txt.br"))).toString()).toBe("User-agent: *");
    expect(gunzipSync(readFileSync(join(dist, "robots.txt.gz"))).toString()).toBe("User-agent: *");
    expect(existsSync(join(dist, "card.png.br"))).toBe(false);
  });

  it("rounds long paths only", () => {
    expect(coarsePaths('"M232.45 126.71L235.40 121.83Z" v1.25')).toBe('"M232 127L235 122Z" v1.25');
  });
});
