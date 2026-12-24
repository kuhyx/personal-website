#!/usr/bin/env bash
# The full checks of the night run on kuhy's PC (the `nightly` bullet in
# CLAUDE.md). Every check runs even when one is red; red ones are named at the end.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

red=()
run() {
    echo "=== $*"
    env "$@" || red+=("$*")
}

run pnpm run test
run pnpm run build
run bash "$HOME/src/utils/scripts/check_md_naming.sh" --all
run PYTHONPATH="$HOME/src/utils" python3 "$HOME/src/utils/md_naming/stale.py"

if ((${#red[@]})); then
    printf 'RED: %s\n' "${red[@]}"
    exit 1
fi
echo "all checks green"
