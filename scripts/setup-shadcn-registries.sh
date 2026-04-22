#!/usr/bin/env bash
# setup-shadcn-registries.sh
#
# Patches components.json with pro registry auth headers by reading API keys
# from .env. Run this before installing pro components with `npx shadcn add`.
#
# Usage:
#   ./scripts/setup-shadcn-registries.sh          # patch components.json
#   ./scripts/setup-shadcn-registries.sh --revert  # restore URL-only format
#
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPONENTS_JSON="$REPO_ROOT/components.json"
ENV_FILE="$REPO_ROOT/.env"

if [ "${1:-}" = "--revert" ]; then
  echo "Reverting components.json to URL-only registries..."
  COMPONENTS_JSON="$COMPONENTS_JSON" node -e '
    const fs = require("fs");
    const path = process.env.COMPONENTS_JSON;
    const config = JSON.parse(fs.readFileSync(path, "utf8"));
    for (const [key, val] of Object.entries(config.registries)) {
      if (typeof val === "object" && val.url) {
        config.registries[key] = val.url;
      }
    }
    fs.writeFileSync(path, JSON.stringify(config, null, 2) + "\n");
  '
  echo "Done. components.json reverted to URL-only format."
  exit 0
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "Error: .env file not found at $ENV_FILE"
  echo "Copy .env.example to .env and fill in the API keys first."
  exit 1
fi

# Source env vars (only the ones we need)
SHADCNBLOCKS_API_KEY=""
CULT_UI_PRO_API_KEY=""
KOKONUTUI_PRO_API_KEY=""

while IFS='=' read -r key value; do
  # Skip comments and empty lines
  [[ -z "$key" || "$key" == \#* ]] && continue
  # Trim whitespace
  key=$(echo "$key" | xargs)
  value=$(echo "$value" | xargs)
  case "$key" in
    SHADCNBLOCKS_API_KEY) SHADCNBLOCKS_API_KEY="$value" ;;
    CULT_UI_PRO_API_KEY) CULT_UI_PRO_API_KEY="$value" ;;
    KOKONUTUI_PRO_API_KEY) KOKONUTUI_PRO_API_KEY="$value" ;;
  esac
done < "$ENV_FILE"

MISSING=0
if [ -z "$SHADCNBLOCKS_API_KEY" ]; then echo "Warning: SHADCNBLOCKS_API_KEY is empty"; MISSING=1; fi
if [ -z "$CULT_UI_PRO_API_KEY" ]; then echo "Warning: CULT_UI_PRO_API_KEY is empty"; MISSING=1; fi
if [ -z "$KOKONUTUI_PRO_API_KEY" ]; then echo "Warning: KOKONUTUI_PRO_API_KEY is empty"; MISSING=1; fi

if [ "$MISSING" -eq 1 ]; then
  echo ""
  echo "Some keys are missing. Pro registries without keys will be skipped."
  echo ""
fi

echo "Patching components.json with pro registry auth headers..."

COMPONENTS_JSON="$COMPONENTS_JSON" \
SHADCNBLOCKS_API_KEY="$SHADCNBLOCKS_API_KEY" \
CULT_UI_PRO_API_KEY="$CULT_UI_PRO_API_KEY" \
KOKONUTUI_PRO_API_KEY="$KOKONUTUI_PRO_API_KEY" \
node -e '
  const fs = require("fs");
  const path = process.env.COMPONENTS_JSON;
  const config = JSON.parse(fs.readFileSync(path, "utf8"));

  const shadcnKey = process.env.SHADCNBLOCKS_API_KEY;
  const cultKey = process.env.CULT_UI_PRO_API_KEY;
  const kokonutKey = process.env.KOKONUTUI_PRO_API_KEY;

  if (shadcnKey) {
    config.registries["@shadcnblocks"] = {
      url: typeof config.registries["@shadcnblocks"] === "string"
        ? config.registries["@shadcnblocks"]
        : config.registries["@shadcnblocks"].url,
      headers: { Authorization: "Bearer " + shadcnKey }
    };
  }

  if (cultKey) {
    config.registries["@cult-ui-pro"] = {
      url: typeof config.registries["@cult-ui-pro"] === "string"
        ? config.registries["@cult-ui-pro"]
        : config.registries["@cult-ui-pro"].url,
      headers: { "X-API-Key": cultKey }
    };
  }

  if (kokonutKey) {
    config.registries["@kokonutui-pro"] = {
      url: typeof config.registries["@kokonutui-pro"] === "string"
        ? config.registries["@kokonutui-pro"]
        : config.registries["@kokonutui-pro"].url,
      headers: { "X-API-Key": kokonutKey }
    };
  }

  fs.writeFileSync(path, JSON.stringify(config, null, 2) + "\n");
'

echo ""
echo "Done! components.json now has auth headers for pro registries."
echo ""
echo "You can now install pro components:"
echo "  npx shadcn add @shadcnblocks/hero-125"
echo "  npx shadcn add @cult-ui-pro/some-component"
echo "  npx shadcn add @kokonutui-pro/some-component"
echo ""
echo "When finished, revert components.json to remove keys:"
echo "  ./scripts/setup-shadcn-registries.sh --revert"
echo ""
echo "IMPORTANT: Do not commit components.json while it contains auth headers."
