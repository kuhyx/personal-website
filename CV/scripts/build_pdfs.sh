#!/bin/bash
# Build every CV PDF with the vendored kuhy-credit.sty on TeX's search path.
# generic/ renders cv.json via build_cv.py (cv-en.pdf, cv-pl.pdf) and builds
# cv.pdf from the generated cv.tex; the variant CVs build their cv.tex as is.
# magisterskie/ is a frozen 2024 copy whose cv.tex no longer compiles cleanly;
# it is not rebuilt.
# Usage: scripts/build_pdfs.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
readonly ROOT
readonly VARIANTS=(scalo/en scalo/pl ai_clearing_parp/en ai_clearing_parp/pl generic)
export TEXINPUTS="$ROOT/kuhy-credit//:"

# Two passes for cross-references; halt on the first LaTeX error.
compile() {
    local dir="$1" name="$2"
    local pass
    for pass in 1 2; do
        if ! (cd "$dir" && pdflatex -interaction=nonstopmode -halt-on-error "$name.tex" >/dev/null); then
            echo "FAILED (pass $pass): $dir/$name.tex, see $dir/$name.log" >&2
            exit 1
        fi
    done
    rm -f -- "$dir/$name.aux" "$dir/$name.log" "$dir/$name.out"
    echo "built $dir/$name.pdf"
}

main() {
    python3 "$ROOT/generic/build_cv.py"
    local v
    for v in "${VARIANTS[@]}"; do
        compile "$ROOT/$v" cv
    done
}

main "$@"
