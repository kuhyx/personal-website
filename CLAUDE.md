## Blog posts

Before writing, editing or reviewing ANY post in `src/content/blog/`, load the `blog-writing` skill (`~/.claude/skills/blog-writing/SKILL.md`); `pnpm lint:blog` enforces its mechanical rules and runs in `pnpm lint` and `pnpm build`.

## Commands

- run: `pnpm run dev`
- test: `pnpm run test`
- nightly: `scripts/nightly.sh`
- test-changed: `scripts/test_changed.sh`
- lint: n/a: dropped (kuhy, 2026-11-27)
- coverage: n/a: dropped (kuhy, 2026-11-27)
- coverage-gaps: n/a: dropped (kuhy, 2026-11-27)
- deploy: `scripts/deploy.sh`
