#!/bin/bash
# Fail unless every page of every committed CV PDF carries the kuhy credit:
# the logo drawn by kuhy-credit.sty is a link annotation to the credit URL.
# Usage: scripts/check_logo.sh   (needs poppler's pdfinfo)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
readonly ROOT
readonly URL="https://kuhy.duckdns.org"
# Frozen 2024 copy: its cv.tex no longer compiles cleanly, so it is not rebuilt.
readonly FROZEN="magisterskie/"

main() {
    local pdf pages linked failed=0
    while IFS= read -r pdf; do
        [[ "$pdf" == "$FROZEN"* ]] && continue
        pages="$(pdfinfo "$ROOT/$pdf" | awk '/^Pages:/ {print $2}')"
        linked="$(pdfinfo -url "$ROOT/$pdf" | awk -v u="$URL" '$3 == u {print $1}' | sort -u | wc -l)"
        if [[ "$linked" -ne "$pages" ]]; then
            echo "missing logo: $pdf ($linked of $pages pages link $URL)"
            failed=1
        fi
    done < <(git -C "$ROOT" ls-files '*.pdf')
    if [[ "$failed" -ne 0 ]]; then
        echo "fix: scripts/build_pdfs.sh, then commit the PDFs"
        exit 1
    fi
    echo "every CV page links $URL"
}

main "$@"
