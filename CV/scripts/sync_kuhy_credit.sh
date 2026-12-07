#!/bin/bash
# Vendor kuhy-credit.sty (the shared "Created by kuhy" logo for LaTeX) from the
# pinned kuhyx/utils tag into kuhy-credit/. Never edit the copy by hand: bump
# TAG here and rerun. --check exits 1 when the copy differs from the tag.
# Usage: scripts/sync_kuhy_credit.sh [--check]
set -euo pipefail

readonly TAG="kuhy-credit-v0.3.0"
readonly REPO="https://github.com/kuhyx/utils"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
readonly ROOT
readonly DEST="$ROOT/kuhy-credit/kuhy-credit.sty"
CACHE="$(mktemp -d)"
readonly CACHE
trap 'rm -rf -- "$CACHE"' EXIT

main() {
    git clone -q --depth 1 --branch "$TAG" "$REPO" "$CACHE/utils" 2>/dev/null
    local src="$CACHE/utils/kuhy_credit/latex/kuhy-credit.sty"
    if [[ "${1:-}" == "--check" ]]; then
        if ! cmp -s "$src" "$DEST"; then
            echo "kuhy-credit/kuhy-credit.sty differs from $TAG: run scripts/sync_kuhy_credit.sh"
            exit 1
        fi
        echo "kuhy-credit.sty matches $TAG"
        return
    fi
    mkdir -p "$(dirname "$DEST")"
    cp "$src" "$DEST"
    echo "vendored kuhy-credit.sty from $TAG"
}

main "$@"
