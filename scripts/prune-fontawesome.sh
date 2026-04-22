#!/usr/bin/env bash
# -------------------------------------------------------------------
# prune-fontawesome.sh
#
# Scans the pre-rendered docs (public/github/) and source code (src/)
# for fontawesome icon references, then removes every SVG in
# public/fonts/fontawesome/thin/ that is NOT used.
#
# Run AFTER `bun run prebuild` (so docs content is available to scan)
# but BEFORE `vercel build` (so the build only copies used icons).
#
# Usage:  bash scripts/prune-fontawesome.sh [--dry-run]
# -------------------------------------------------------------------
set -euo pipefail

ICON_DIR="public/fonts/fontawesome/thin"

if [ ! -d "$ICON_DIR" ]; then
  echo "⚠ Icon directory $ICON_DIR not found — skipping prune."
  exit 0
fi

SCAN_DIRS=("public/github" "src")

DRY_RUN=false
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=true

echo "Pruning from: $ICON_DIR"

# Collect every icon name referenced in scanned dirs.
# Matches these patterns:
#   icon="name"           — MDX card components in pre-rendered docs
#   icon=\"name\"         — JSON-escaped variant
#   data-icon="name"      — FontAwesome rendered SVGs
#   fontawesome/thin/name — direct path references in source code
USED_ICONS=$(
  {
    grep -rohE 'icon[=:]\\?"[^"\\]+\\?"' "${SCAN_DIRS[@]}" 2>/dev/null \
      | sed -E 's/.*[=:]\\?"//; s/\\?"$//' || true
    grep -rohE 'fontawesome/thin/[a-z0-9-]+' "${SCAN_DIRS[@]}" 2>/dev/null \
      | sed -E 's|.*/||' || true
  } | sort -u
)

# Count totals
TOTAL=$(find "$ICON_DIR" -maxdepth 1 -name '*.svg' | wc -l | tr -d ' ')
USED_COUNT=$(echo "$USED_ICONS" | grep -c . || true)

echo "FontAwesome prune: $TOTAL icons total, $USED_COUNT referenced in content."

if [ "$TOTAL" -eq 0 ]; then
  echo "No icons found — nothing to prune."
  exit 0
fi

REMOVED=0

for svg in "$ICON_DIR"/*.svg; do
  name=$(basename "$svg" .svg)
  # Use if/else instead of `if !` to avoid bash 3.2 issues with negated pipelines
  if echo "$USED_ICONS" | grep -qx "$name"; then
    : # icon is used — keep it
  else
    if $DRY_RUN; then
      echo "  [dry-run] would remove: $name.svg"
    else
      rm "$svg"
    fi
    REMOVED=$((REMOVED + 1))
  fi
done

KEPT=$((TOTAL - REMOVED))

if $DRY_RUN; then
  echo "Dry run complete: would remove $REMOVED icons, keeping $KEPT."
else
  echo "Pruned $REMOVED unused icons. $KEPT icons kept."
fi
