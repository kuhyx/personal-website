/**
 * The `/apps` page: every repo's browser version, listed live.
 *
 * `~/src/utils/site_app/publish.py` puts the apps on the server and rewrites
 * `/apps/catalog.json`, so publishing an app never needs a build of this site.
 * All apps share this origin; `site_app/sandbox.js` names whatever an app
 * stores `app:<name>:...`, which is how one app's data can be cleared here.
 *
 * textgate: the only words painted are the apps' names. A summary is the
 * link's description, spoken and shown on hover.
 */

import * as glyphs from "./glyphs";
import { iconElement } from "./icons";

/** One entry of `/apps/catalog.json`. */
export interface CatalogApp {
  readonly name: string;
  readonly title: string;
  readonly summary: string;
  readonly kind: "tool" | "game";
  readonly limits: string;
  readonly shot: string;
}

/** The browser stores an app may have written to; absent ones are skipped. */
export interface Stores {
  readonly local: Storage;
  readonly session: Storage;
  readonly idb?: IDBFactory | undefined;
  readonly caches?: CacheStorage | undefined;
  readonly files?: (() => Promise<FileSystemDirectoryHandle>) | undefined;
}

const CATALOG_URL = "/apps/catalog.json";
/** How long a clear button stays armed after its first tap. */
export const ARMED_MS = 4000;

const SECTIONS: readonly { kind: CatalogApp["kind"]; icon: string; label: string }[] = [
  { kind: "tool", icon: glyphs.tools, label: "Tools" },
  { kind: "game", icon: glyphs.games, label: "Games" },
];

/** This page's own stores. */
export function browserStores(win: Window & typeof globalThis): Stores {
  // Absent on plain http, whatever the DOM types say.
  const storage = win.navigator.storage as Partial<StorageManager> | undefined;
  return {
    local: win.localStorage,
    session: win.sessionStorage,
    idb: win.indexedDB,
    caches: win.caches,
    files: storage?.getDirectory === undefined ? undefined : storage.getDirectory.bind(storage),
  };
}

/** Fetch the catalog; a missing or broken one is an error the page shows. */
export async function fetchCatalog(): Promise<CatalogApp[]> {
  const reply = await fetch(CATALOG_URL, { cache: "no-cache" });
  if (!reply.ok) {
    throw new Error(`The app list did not load (HTTP ${String(reply.status)}).`);
  }
  return (await reply.json()) as CatalogApp[];
}

function prefixOf(name: string): string {
  return `app:${name}:`;
}

function keysIn(area: Storage, prefix: string): string[] {
  const keys = Array.from({ length: area.length }, (_, index) => area.key(index) ?? "");
  return keys.filter((key) => key.startsWith(prefix));
}

async function databasesOf(idb: IDBFactory | undefined, prefix: string): Promise<string[]> {
  const all = (await idb?.databases()) ?? [];
  return all.flatMap((db) => (db.name?.startsWith(prefix) === true ? [db.name] : []));
}

async function cachesOf(caches: CacheStorage | undefined, prefix: string): Promise<string[]> {
  return ((await caches?.keys()) ?? []).filter((key) => key.startsWith(prefix));
}

async function filesOf(files: Stores["files"], prefix: string): Promise<string[]> {
  if (files === undefined) {
    return [];
  }
  const names: string[] = [];
  for await (const name of (await files()).keys()) {
    if (name.startsWith(prefix)) {
      names.push(name);
    }
  }
  return names;
}

/** Whether this browser holds anything the app saved. */
export async function hasData(stores: Stores, name: string): Promise<boolean> {
  const prefix = prefixOf(name);
  return (
    keysIn(stores.local, prefix).length > 0 ||
    (await databasesOf(stores.idb, prefix)).length > 0 ||
    (await cachesOf(stores.caches, prefix)).length > 0 ||
    (await filesOf(stores.files, prefix)).length > 0
  );
}

function dropDatabase(idb: IDBFactory, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = idb.deleteDatabase(name);
    request.onsuccess = () => { resolve(); };
    // Open in another tab: the browser deletes it once that tab closes.
    request.onblocked = () => { resolve(); };
    request.onerror = () => { reject(request.error ?? new Error(`Could not delete ${name}`)); };
  });
}

/** Delete everything one app saved in this browser, and nothing else. */
export async function clearData(stores: Stores, name: string): Promise<void> {
  const prefix = prefixOf(name);
  for (const area of [stores.local, stores.session]) {
    keysIn(area, prefix).forEach((key) => { area.removeItem(key); });
  }
  const { idb, caches, files } = stores;
  if (idb !== undefined) {
    await Promise.all((await databasesOf(idb, prefix)).map((db) => dropDatabase(idb, db)));
  }
  if (caches !== undefined) {
    await Promise.all((await cachesOf(caches, prefix)).map((key) => caches.delete(key)));
  }
  for (const file of await filesOf(files, prefix)) {
    await (await files?.())?.removeEntry(file, { recursive: true });
  }
}

function setGlyph(button: HTMLButtonElement, icon: string, label: string): void {
  button.replaceChildren(iconElement(button.ownerDocument, icon));
  button.setAttribute("aria-label", label);
  button.title = label;
}

/** The two-tap clear button: the first tap arms it, the second one deletes. */
function clearButton(doc: Document, app: CatalogApp, stores: Stores): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "icon-btn on-image app-card__clear";
  const rest = (): void => {
    delete button.dataset.armed;
    setGlyph(button, glyphs.clear, `Delete what I saved in ${app.title}`);
  };
  rest();
  button.addEventListener("blur", rest);
  button.addEventListener("click", () => {
    if (button.dataset.armed === undefined) {
      button.dataset.armed = "";
      setGlyph(button, glyphs.error, `Tap again to delete everything you saved in ${app.title}`);
      setTimeout(rest, ARMED_MS);
      return;
    }
    clearData(stores, app.name).then(() => { button.remove(); }, rest);
  });
  return button;
}

/** One app: its phone screenshot and name, linked; a clear button if it saved data. */
export async function appCard(doc: Document, app: CatalogApp, stores: Stores): Promise<HTMLElement> {
  const card = doc.createElement("article");
  card.className = "card app-card";
  const link = doc.createElement("a");
  link.href = `/apps/${app.name}/`;
  link.title = [app.summary, app.limits].filter((text) => text !== "").join(" ");
  const shot = doc.createElement("img");
  shot.src = app.shot;
  shot.alt = "";
  shot.loading = "lazy";
  shot.width = 390;
  shot.height = 844;
  const name = doc.createElement("h3");
  name.textContent = app.title;
  link.append(shot, name);
  card.append(link);
  if (await hasData(stores, app.name)) {
    card.append(clearButton(doc, app, stores));
  }
  return card;
}

function state(doc: Document, icon: string, label: string, role?: string): HTMLParagraphElement {
  const line = doc.createElement("p");
  line.className = "projects__state";
  const spoken = doc.createElement("span");
  spoken.className = "sr-only";
  spoken.textContent = label;
  line.append(iconElement(doc, icon), spoken);
  if (role !== undefined) {
    line.classList.add("projects__state--error");
    line.setAttribute("role", role);
  }
  return line;
}

async function section(
  doc: Document,
  { kind, icon, label }: (typeof SECTIONS)[number],
  apps: readonly CatalogApp[],
  stores: Stores,
): Promise<HTMLElement | null> {
  const mine = apps.filter((app) => app.kind === kind);
  if (mine.length === 0) {
    return null;
  }
  const part = doc.createElement("section");
  const heading = doc.createElement("h2");
  heading.setAttribute("aria-label", label);
  heading.title = label;
  heading.append(iconElement(doc, icon));
  const grid = doc.createElement("div");
  grid.className = "apps__grid";
  grid.append(...(await Promise.all(mine.map((app) => appCard(doc, app, stores)))));
  part.append(heading, grid);
  return part;
}

/**
 * Load the catalog into `container`: tools, then games.
 *
 * Never rejects: a list that did not load is a state the visitor sees.
 */
export async function mountApps(
  container: HTMLElement,
  stores: Stores,
  load: () => Promise<CatalogApp[]> = fetchCatalog,
): Promise<void> {
  const doc = container.ownerDocument;
  try {
    const apps = await load();
    const parts = await Promise.all(SECTIONS.map((entry) => section(doc, entry, apps, stores)));
    const shown = parts.filter((part) => part !== null);
    container.replaceChildren(...(shown.length > 0 ? shown : [state(doc, glyphs.empty, "No apps yet.")]));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "The app list did not load.";
    container.replaceChildren(state(doc, glyphs.error, message, "alert"));
  }
  container.removeAttribute("aria-busy");
}
