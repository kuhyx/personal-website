import { usedCss } from "../scripts/used-css";

const shared = "/* .gone */ .btn{} .chip{} .fab{}";
const page = {
  markup: '<a class="btn own">x</a>',
  code: 'e.className = `chip`; read("--kept")',
  shared,
};

describe("usedCss", () => {
  it("keeps what the markup or a script names, and drops the other shared rules", () => {
    expect(usedCss(".btn,.fab{a:1}.chip{a:2}.fab{a:3}.mine{a:4}", page)).toBe(".btn{a:1}.chip{a:2}.mine{a:4}");
  });

  it("drops the rules of an element the page does not have, not what is only negated", () => {
    expect(usedCss("input[type=range]{a:1}a:not(.fab){a:2}.btn:where(:not(.fab))>td{a:3}", page)).toBe("a:not(.fab){a:2}");
  });

  it("drops a selector when nothing in its list can match", () => {
    const css = ":is(input,textarea)::placeholder{a:1}:where(.fab,input) svg{a:2}:is(.btn,.fab)>svg{a:3}";
    expect(usedCss(css, page)).toBe(":is(.btn,.fab)>svg{a:3}");
  });

  it("walks into media rules, removes the empty ones and keeps other at-rules", () => {
    const css = "@media print{.fab{a:1}}@media screen{.fab{a:1}.btn{a:2}}@keyframes k{0%{a:1}}";
    expect(usedCss(css, page)).toBe("@media screen{.btn{a:2}}@keyframes k{0%{a:1}}");
  });

  it("drops the custom properties nothing reads", () => {
    const css = ":root{--a:var(--b);--b:1px;--c:2px;--kept:3px}.btn{width:var(--a)}@media print{:root{--c:1px}}";
    expect(usedCss(css, page)).toBe(":root{--a:var(--b);--b:1px;--kept:3px}.btn{width:var(--a)}");
  });
});
