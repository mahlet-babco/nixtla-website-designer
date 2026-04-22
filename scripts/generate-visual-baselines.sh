#!/bin/bash
# Generates visual baseline snapshots for the visual regression tests.
# Run locally ONCE to initialize baselines, or after intentional UI changes to update them.
#
# Usage: ./scripts/generate-visual-baselines.sh
#
# Requires: either a dev server running on localhost:3000 (bun run dev)
#           OR a production build present (.next/ directory).

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$REPO_ROOT"

echo "Generating visual regression baselines..."
echo "  Target: e2e/visual-regression/snapshots.spec.ts-snapshots/"
echo ""

SERVER_PID=""

# Start a production server if no server is already running on port 3000
if ! curl -s http://localhost:3000 > /dev/null 2>&1; then
  echo "No server detected on localhost:3000."

  if [ ! -d ".next" ]; then
    echo "No production build found. Running bun run build first..."
    bun run build
  fi

  echo "Starting production server..."
  bun start &
  SERVER_PID=$!

  # Wait up to 30s for the server to become available
  echo "Waiting for server to start..."
  for i in $(seq 1 30); do
    if curl -s http://localhost:3000 > /dev/null 2>&1; then
      echo "Server ready."
      break
    fi
    sleep 1
  done

  if ! curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "ERROR: Server did not start within 30 seconds."
    kill "$SERVER_PID" 2>/dev/null || true
    exit 1
  fi
fi

bunx playwright test e2e/visual-regression/snapshots.spec.ts --update-snapshots

echo ""
echo "Baselines generated: e2e/visual-regression/snapshots.spec.ts-snapshots/"
echo ""
echo "Next steps:"
echo "  1. Review the generated snapshots in the directory above"
echo "  2. Commit when satisfied:"
echo "     git add e2e/visual-regression/snapshots.spec.ts-snapshots/"
echo "     git commit -m 'chore: update visual regression baselines'"

if [ -n "$SERVER_PID" ]; then
  kill "$SERVER_PID" 2>/dev/null || true
fi
