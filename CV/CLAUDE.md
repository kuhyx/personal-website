## Commands

- run: `scripts/build_pdfs.sh` (builds every CV PDF with the vendored kuhy logo package)
- test: `scripts/check_logo.sh && scripts/sync_kuhy_credit.sh --check`
- test-changed: `scripts/check_logo.sh && scripts/sync_kuhy_credit.sh --check`
- lint: n/a: dropped (kuhy, 2026-11-27)
- coverage: n/a: no automated tests yet
- coverage-gaps: n/a: no automated tests yet
- deploy: none (CV documents: PDFs built locally and sent by hand; nothing installed or hosted)

## kuhy logo

`kuhy-credit/kuhy-credit.sty` is vendored from kuhyx/utils (`kuhy_credit`, LaTeX stack)
by `scripts/sync_kuhy_credit.sh`; bump its `TAG`, never edit the copy. Every CV puts
`\kuhycreditcorner` in its preamble. `magisterskie/` is a frozen 2024 copy that is not
rebuilt.
