import { getByRole, queryByRole } from "@testing-library/dom";
import { ARMED_MS, clearData, fetchCatalog, hasData, mountApps, type CatalogApp, type Stores } from "./apps";
import { visibleWords } from "../test/visible-words";

const todo: CatalogApp = {
  name: "todo",
  title: "Todo",
  summary: "Notes and tasks.",
  kind: "tool",
  limits: "No sync.",
  shot: "/apps/todo/_shot.webp",
};
const game: CatalogApp = { ...todo, name: "margin-call", title: "Margin Call", kind: "game", limits: "" };

/** A database factory holding `names`; `outcome` is what each delete reports. */
function fakeIdb(names: string[], outcome: "onsuccess" | "onblocked" | "onerror" = "onsuccess"): IDBFactory {
  return {
    databases: () => Promise.resolve(names.map((name) => ({ name, version: 1 }))),
    deleteDatabase: (name: string) => {
      const request: Record<string, (() => void) | null> = {};
      queueMicrotask(() => {
        if (outcome === "onsuccess") {
          names.splice(names.indexOf(name), 1);
        }
        request[outcome]?.();
      });
      return request;
    },
  } as unknown as IDBFactory;
}

function fakeCaches(names: string[]): CacheStorage {
  return {
    keys: () => Promise.resolve([...names]),
    delete: (name: string) => Promise.resolve(names.splice(names.indexOf(name), 1).length > 0),
  } as unknown as CacheStorage;
}

function fakeFiles(names: string[]): Stores["files"] {
  const root = {
    async *keys() {
      yield* [...(await Promise.resolve(names))];
    },
    removeEntry: (name: string) => Promise.resolve(void names.splice(names.indexOf(name), 1)),
  };
  return () => Promise.resolve(root as unknown as FileSystemDirectoryHandle);
}

function stores(extra: Partial<Stores> = {}): Stores {
  return { local: localStorage, session: sessionStorage, ...extra };
}

function container(): HTMLElement {
  document.body.innerHTML = '<div aria-busy="true"></div>';
  return document.body.firstElementChild as HTMLElement;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("app data", () => {
  it("is found in any one store, and only under the app's own prefix", async () => {
    localStorage.setItem("app:todo-two:x", "1");
    expect(await hasData(stores({ idb: fakeIdb(["app:other:db"]) }), "todo")).toBe(false);
    expect(await hasData(stores({ idb: fakeIdb(["app:todo:db"]) }), "todo")).toBe(true);
    expect(await hasData(stores({ caches: fakeCaches(["app:todo:c"]) }), "todo")).toBe(true);
    expect(await hasData(stores({ files: fakeFiles(["app:todo:f"]) }), "todo")).toBe(true);
    localStorage.setItem("app:todo:x", "1");
    expect(await hasData(stores(), "todo")).toBe(true);
  });

  it("is cleared for one app from every store, leaving the others", async () => {
    const [dbs, kept, files] = [["app:todo:a", "app:game:a"], ["app:todo:c", "site"], ["app:todo:f", "app:game:f"]];
    localStorage.setItem("app:todo:x", "1");
    localStorage.setItem("app:todo:y", "2");
    localStorage.setItem("app:game:x", "3");
    sessionStorage.setItem("app:todo:s", "4");
    await clearData(stores({ idb: fakeIdb(dbs), caches: fakeCaches(kept), files: fakeFiles(files) }), "todo");
    expect(Object.keys(localStorage)).toEqual(["app:game:x"]);
    expect(sessionStorage).toHaveLength(0);
    expect([dbs, kept, files]).toEqual([["app:game:a"], ["site"], ["app:game:f"]]);
  });

  it("does not hang on a database open in another tab, and reports a failed delete", async () => {
    await expect(clearData(stores({ idb: fakeIdb(["app:todo:a"], "onblocked") }), "todo")).resolves.toBeUndefined();
    await expect(clearData(stores({ idb: fakeIdb(["app:todo:a"], "onerror") }), "todo")).rejects.toThrow("app:todo:a");
  });
});

describe("mountApps", () => {
  it("lists tools, then games, painting only their names", async () => {
    const node = container();
    await mountApps(node, stores(), () => Promise.resolve([game, todo]));
    expect([...node.querySelectorAll("h2")].map((h) => h.getAttribute("aria-label"))).toEqual(["Tools", "Games"]);
    const link = getByRole(node, "link", { name: "Todo" });
    expect(link).toHaveAttribute("href", "/apps/todo/");
    expect(link).toHaveAttribute("title", "Notes and tasks. No sync.");
    expect(visibleWords(node, ["Todo", "Margin Call"])).toEqual([]);
    expect(node).not.toHaveAttribute("aria-busy");
    expect(queryByRole(node, "button")).toBeNull();
  });

  it("offers to clear only an app with data, and deletes on the second tap", async () => {
    localStorage.setItem("app:todo:x", "1");
    const node = container();
    await mountApps(node, stores(), () => Promise.resolve([game, todo]));
    getByRole(node, "button", { name: "Delete what I saved in Todo" }).click();
    expect(localStorage).toHaveLength(1);
    getByRole(node, "button", { name: /^Tap again/ }).click();
    await vi.waitFor(() => { expect(queryByRole(node, "button")).toBeNull(); });
    expect(localStorage).toHaveLength(0);
  });

  it("disarms the clear button after a while", async () => {
    localStorage.setItem("app:todo:x", "1");
    const node = container();
    await mountApps(node, stores(), () => Promise.resolve([todo]));
    vi.useFakeTimers();
    getByRole(node, "button").click();
    vi.advanceTimersByTime(ARMED_MS);
    vi.useRealTimers();
    expect(getByRole(node, "button", { name: "Delete what I saved in Todo" })).toBeInstanceOf(HTMLElement);
  });

  it("shows the empty and the error state", async () => {
    const node = container();
    await mountApps(node, stores(), () => Promise.resolve([]));
    expect(node.textContent).toBe("No apps yet.");
    await mountApps(node, stores(), () => Promise.reject(new Error("offline")));
    expect(getByRole(node, "alert").textContent).toBe("offline");
  });
});

describe("fetchCatalog", () => {
  it("returns the list, and turns an HTTP error into a message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json([todo])).mockResolvedValueOnce(new Response("", { status: 404 })));
    expect(await fetchCatalog()).toEqual([todo]);
    await expect(fetchCatalog()).rejects.toThrow("HTTP 404");
    vi.unstubAllGlobals();
  });
});
