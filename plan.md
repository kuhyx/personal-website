## Approach
Fix personal-website: nolimit.red coverage-gaps failure.

The no-limit runner invokes:
`coverage-gaps coverage/lcov.info --json --max-files 10 > .nolimit-gaps.json; c=$?; [ $c -le 1 ] || exit $c`

Failure: `coverage-gaps: cannot read coverage/lcov.info: No such file or directory`
(vitest coverage config only emitted `clover`/`json`, no `lcov` reporter, so `coverage/lcov.info` was never written.)

Fix: add `lcov` reporter to vitest coverage reporters in vitest.config.ts so `coverage/lcov.info` is generated during `pnpm run coverage`.

## Acceptance
C1. `coverage-gaps coverage/lcov.info --json --max-files 10 > .nolimit-gaps.json` exits <= 1 (observed exit 0).
Tests green; committed in worktree only; no push/deploy.