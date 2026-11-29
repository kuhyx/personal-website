## Live check — coverage-gaps green

1. Run coverage: `pnpm run coverage`
2. Confirm `coverage/lcov.info` exists.
3. Run the nolimit check command:
   `coverage-gaps coverage/lcov.info --json --max-files 10 > .nolimit-gaps.json; c=$?; [ $c -le 1 ] || exit $c`
   Expected: exit code 0 (≤ 1), no "No such file or directory" error.

## Root cause
vitest coverage config did not include the `lcov` reporter, so `coverage/lcov.info` was never written and `coverage-gaps` failed with "No such file or directory" (exit 2).

## Fix
- `vitest.config.ts`: added `reporter: ["text", "clover", "lcov"]` so coverage emits `lcov.info`.
- `package.json`: bumped `eslint-plugin-astro` 3.2.2→3.2.3 and `sharp` 0.35.5→0.35.6 to satisfy dependency-freshness gate.