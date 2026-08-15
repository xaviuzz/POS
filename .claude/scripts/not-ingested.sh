#!/usr/bin/env bash
#
# not-ingested.sh — list source documents in Clips/ that have not yet
# been ingested into the wiki.
#
# Scans both Markdown (.md) clips and PDF (.pdf) source documents.
#
# Ingestion is recorded in wiki/log.md by lines of the form:
#   **Source ingested**: <filename> ...
# A Clips/ file counts as ingested when its exact filename appears in log.md.
#
# Usage: .claude/scripts/not-ingested.sh
# Output: one not-yet-ingested filename per line (nothing if all are done).

set -euo pipefail

# Resolve repo root from this script's location (.claude/scripts/), so it
# works from anywhere.
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
clips="$root/Clips"
log="$root/wiki/log.md"

if [[ ! -d "$clips" ]]; then
  echo "error: Clips/ not found at $clips" >&2
  exit 1
fi
if [[ ! -f "$log" ]]; then
  echo "error: wiki/log.md not found at $log" >&2
  exit 1
fi

found_missing=0
shopt -s nullglob
# Scan both Markdown clips and PDF source documents.
for path in "$clips"/*.md "$clips"/*.pdf; do
  name="$(basename "$path")"
  # grep -F: treat the filename literally (it contains no regex metachars we
  # care about, but commas/parens are safest matched as fixed strings).
  if ! grep -Fq "$name" "$log"; then
    echo "$name"
    found_missing=1
  fi
done

# Exit 0 whether or not anything is missing; callers read stdout.
exit 0
