/**
 * The shared control sheet styles every control there is; a page draws a few of
 * them. This drops the rules a page cannot match, so the sheet stays unchanged
 * in the library and the page stays inside its first answer. A rule of the
 * page's own classes is never dropped.
 */

/** Elements the shared sheet styles that many pages do not have. */
const ELEMENTS = ["button", "input", "select", "textarea", "table", "thead", "tbody", "tr", "th", "td", "dialog", "progress", "meter", "fieldset", "legend", "details", "summary"];

export interface Page {
  /** The page's HTML without its style, plus what it loads later. */
  readonly markup: string;
  /** Every script the page can run. */
  readonly code: string;
  /** The shared sheet: only its classes can be called unused. */
  readonly shared: string;
}

/** A class is used when the markup or a script names it as a whole word. */
function namesClass(name: string, { markup, code }: Page): boolean {
  const inMarkup = [...markup.matchAll(/class="([^"]*)"/g)].some(([, list]) => list?.split(/\s+/).includes(name));
  return inMarkup || new RegExp(`(?<=["'\`\\s.])${name}(?=["'\`\\s.$\\\\])`).test(code);
}

function hasElement(tag: string, { markup, code }: Page): boolean {
  const written = new RegExp(`<${tag}\\b`);
  return written.test(markup) || written.test(code) || new RegExp(`["'\`]${tag}["'\`]`).test(code);
}

/** Splits at `separator` outside brackets. */
function split(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let at = 0; at < text.length; at++) {
    const char = text.charAt(at);
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === separator && depth === 0) {
      parts.push(text.slice(from, at));
      from = at + 1;
    }
  }
  parts.push(text.slice(from));
  return parts;
}

/**
 * A selector without its brackets and functional pseudo-classes, and the lists
 * of each `:is()` and `:where()` outside them: one of each list has to match.
 */
function unwrap(selector: string): { bare: string; lists: string[] } {
  const text = selector.replace(/\[[^\]]*\]/g, "");
  const lists: string[] = [];
  const call = /:([\w-]+)\(/g;
  let bare = "";
  let from = 0;
  for (let match = call.exec(text); match !== null; match = call.exec(text)) {
    let end = call.lastIndex;
    for (let depth = 1; depth > 0 && end < text.length; end++) {
      if (text[end] === "(") depth++;
      else if (text[end] === ")") depth--;
    }
    if (match[1] === "is" || match[1] === "where") lists.push(text.slice(call.lastIndex, end - 1));
    bare += text.slice(from, match.index);
    from = call.lastIndex = end;
  }
  return { bare: bare + text.slice(from), lists };
}

function canMatch(selector: string, page: Page, shared: ReadonlySet<string>): boolean {
  const { bare, lists } = unwrap(selector);
  if (!lists.every((list) => split(list, ",").some((item) => canMatch(item, page, shared)))) return false;
  const classes = [...bare.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((match) => match[1] ?? "");
  if (classes.some((name) => shared.has(name) && !namesClass(name, page))) return false;
  const tags = [...bare.matchAll(/(?:^|[ >+~])([a-z][a-z0-9]*)/g)].map((match) => match[1] ?? "");
  return tags.every((tag) => !ELEMENTS.includes(tag) || hasElement(tag, page));
}

function dropRules(css: string, page: Page, shared: ReadonlySet<string>): string {
  let out = "";
  let from = 0;
  for (let open = css.indexOf("{"); open >= 0; open = css.indexOf("{", from)) {
    let end = open + 1;
    for (let depth = 1; depth > 0 && end < css.length; end++) {
      if (css[end] === "{") depth++;
      else if (css[end] === "}") depth--;
    }
    const statements = split(css.slice(from, open), ";");
    const prelude = (statements.pop() ?? "").trim();
    out += statements.map((statement) => `${statement};`).join("");
    const body = css.slice(open + 1, end - 1);
    if (/^@(?:media|supports|layer|container)\b/.test(prelude)) {
      const inner = dropRules(body, page, shared);
      if (inner !== "") out += `${prelude}{${inner}}`;
    } else if (prelude.startsWith("@")) {
      out += `${prelude}{${body}}`;
    } else {
      const selectors = split(prelude, ",").filter((selector) => canMatch(selector, page, shared));
      if (selectors.length > 0) out += `${selectors.join(",")}{${body}}`;
    }
    from = end;
  }
  return out + css.slice(from);
}

/** Drops the custom properties nothing reads, and the rules that leaves empty. */
function dropProperties(css: string, { markup, code }: Page): string {
  const named = new Set([...(markup + code).matchAll(/--[\w-]+/g)].map(([name]) => name));
  let out = css;
  for (let before = ""; before !== out; ) {
    before = out;
    const read = new Set([...out.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]));
    out = out
      .replace(/(?<=[{;])(--[\w-]+):[^;{}]*(?:;|(?=\}))/g, (all, name: string) => (read.has(name) || named.has(name) ? all : ""))
      .replace(/[^{};]+\{\}/g, "");
  }
  return out;
}

/** The part of a page's minified style that the page can use. */
export function usedCss(css: string, page: Page): string {
  const shared = new Set([...page.shared.replace(/\/\*.*?\*\//gs, "").matchAll(/\.([A-Za-z_][\w-]*)/g)].map((match) => match[1] ?? ""));
  return dropProperties(dropRules(css, page, shared), page);
}
