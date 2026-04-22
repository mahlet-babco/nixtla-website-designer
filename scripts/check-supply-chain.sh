#!/usr/bin/env bash
# check-supply-chain.sh
#
# Scans bun.lockb / bun.lock / node_modules for known compromised npm packages.
# Run this locally or share with the team after a supply chain disclosure.
#
# Usage:
#   bash scripts/check-supply-chain.sh
#   bash scripts/check-supply-chain.sh --deep   # also scans node_modules recursively
#
# Reference: https://socket.dev/blog/axios-npm-package-compromised

set -euo pipefail

DEEP=false
[[ "${1:-}" == "--deep" ]] && DEEP=true

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

FOUND=0

echo "Supply chain security scan"
echo "=========================="
echo ""

# ── Lockfile presence guard ───────────────────────────────────────────────────
LOCKFILE_FOUND=false
[[ -f "bun.lock" ]] && LOCKFILE_FOUND=true
[[ -f "bun.lockb" ]] && LOCKFILE_FOUND=true

if ! $LOCKFILE_FOUND; then
  echo -e "${YELLOW}WARNING: No lockfile found (bun.lock / bun.lockb).${NC}"
  echo "         Lockfile-based checks will be skipped — run 'bun install' first."
  echo ""
fi

# ── Known compromised packages ────────────────────────────────────────────────
# Format: "package@version:reason"
BLOCKLIST=(
  # Axios supply chain attack — March 2026
  # https://socket.dev/blog/axios-npm-package-compromised
  "axios@0.30.4:Deploys platform-specific RAT (macOS/Windows/Linux) via postinstall"
  "axios@1.14.1:Deploys platform-specific RAT (macOS/Windows/Linux) via postinstall"
  "plain-crypto-js@4.2.0:Malicious dependency injected by compromised axios versions"
  "plain-crypto-js@4.2.1:Malicious dependency injected by compromised axios versions"
  "@shadanai/openclaw@2026.3.28-2:Related to axios supply chain attack (C2: sfrclak.com)"
  "@shadanai/openclaw@2026.3.28-3:Related to axios supply chain attack (C2: sfrclak.com)"
  "@shadanai/openclaw@2026.3.31-1:Related to axios supply chain attack (C2: sfrclak.com)"
  "@shadanai/openclaw@2026.3.31-2:Related to axios supply chain attack (C2: sfrclak.com)"
  "@qqbrowser/openclaw-qbot@0.0.130:Related to axios supply chain attack (C2: sfrclak.com)"
)

check_entry() {
  local PKG_VER="$1"
  local REASON="$2"
  local HIT=false

  # Check bun.lock (text lockfile, bun v1.2+)
  if [[ -f "bun.lock" ]] && grep -qF "\"${PKG_VER}\"" bun.lock 2>/dev/null; then
    HIT=true
  fi

  # Check binary lockfile via string search (bun.lockb) — ASCII, no quotes
  if [[ -f "bun.lockb" ]] && strings bun.lockb 2>/dev/null | grep -qF "${PKG_VER}"; then
    HIT=true
  fi

  # Extract name and version (handles scoped packages like @scope/name@version)
  local PKG_NAME PKG_VERSION
  PKG_NAME="${PKG_VER%@*}"
  PKG_VERSION="${PKG_VER##*@}"

  # Check package.json direct dependencies — match exact and specifier-prefixed
  # forms (^ver, ~ver, >=ver). Escape dots and use a boundary after the version
  # so "1.14.1" does NOT match "1.14.10".
  local ESCAPED_VER
  ESCAPED_VER=$(printf '%s' "${PKG_VERSION}" | sed 's/\./\\./g')
  if grep -qE "\"${PKG_NAME}\": \"[^\"]*${ESCAPED_VER}([^0-9.]|\")" package.json 2>/dev/null; then
    HIT=true
  fi

  # Deep: check node_modules recursively (handles non-hoisted transitive installs)
  if $DEEP; then
    local VER="$PKG_VERSION"
    # Use find to search all nested node_modules paths, not just top-level
    local NESTED_MATCHES
    NESTED_MATCHES=$(find node_modules -maxdepth 8 -name "package.json" \
      -path "*/${PKG_NAME}/package.json" 2>/dev/null | \
      xargs -I{} python3 -c "
import json, sys
try:
    d = json.load(open('{}'))
    if d.get('version','') == '${VER}':
        print('{}')
except Exception:
    pass
" 2>/dev/null || true)
    if [[ -n "$NESTED_MATCHES" ]]; then
      HIT=true
    fi
  fi

  if $HIT; then
    echo -e "  ${RED}FOUND${NC}  ${PKG_VER}"
    echo -e "         ${REASON}"
    FOUND=$((FOUND + 1))
  else
    echo -e "  ${GREEN}OK${NC}     ${PKG_VER}"
  fi
}

echo "Scanning lockfiles for known compromised packages..."
$DEEP && echo "(--deep mode: also checking node_modules recursively)"
echo ""

for ENTRY in "${BLOCKLIST[@]}"; do
  PKG_VER="${ENTRY%%:*}"
  REASON="${ENTRY#*:}"
  check_entry "$PKG_VER" "$REASON"
done

# ── C2 domain check in node_modules (deep mode only) ─────────────────────────
if $DEEP && [[ -d "node_modules" ]]; then
  echo ""
  echo "Scanning node_modules for known C2 domains..."
  C2_DOMAINS=("sfrclak.com" "sfrclak[.]com")
  for DOMAIN in "${C2_DOMAINS[@]}"; do
    MATCHES=$(grep -rl "$DOMAIN" node_modules/ 2>/dev/null || true)
    if [[ -n "$MATCHES" ]]; then
      echo -e "  ${RED}FOUND${NC}  C2 domain '${DOMAIN}' in:"
      echo "$MATCHES" | sed 's/^/         /'
      FOUND=$((FOUND + 1))
    else
      echo -e "  ${GREEN}OK${NC}     C2 domain '${DOMAIN}' not found"
    fi
  done
fi

echo ""
echo "=========================="
if [[ "$FOUND" -gt 0 ]]; then
  echo -e "${RED}COMPROMISED: ${FOUND} issue(s) detected.${NC}"
  echo ""
  echo "Immediate steps:"
  echo "  1. Do NOT run the project until this is resolved."
  echo "  2. Override the package in package.json 'overrides' to a safe version."
  echo "  3. Run 'bun install' to regenerate the lockfile."
  echo "  4. If --deep found hits in node_modules, treat the machine as compromised."
  echo "     Rotate all credentials, API keys, and secrets immediately."
  echo "  5. Check for C2 traffic to sfrclak.com:8000 in network logs."
  echo ""
  echo "Reference: https://socket.dev/blog/axios-npm-package-compromised"
  exit 1
else
  echo -e "${GREEN}CLEAN: No compromised packages detected.${NC}"
fi
