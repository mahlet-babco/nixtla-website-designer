#!/bin/bash
# Register all custom event goals in Plausible Analytics
# Usage: PLAUSIBLE_API_KEY=your_key ./scripts/register-plausible-goals.sh
#
# Requires a Sites API key with write access to nixtla.io
# Generate one at: https://plausible.io/settings → API Keys → New API Key → Sites API

set -euo pipefail

API_KEY="${PLAUSIBLE_API_KEY:?Please set PLAUSIBLE_API_KEY}"
SITE_ID="nixtla.io"
BASE_URL="https://plausible.io/api/v1/sites/goals"

EVENTS=(
  "page_view"
  "signup"
  "login"
  "identify"
  "cta_click"
  "nav_link_clicked"
  "footer_link_clicked"
  "social_link_clicked"
  "key_created"
  "key_deleted"
  "rate_limit_changed"
  "override_scheduled"
  "waitlist_opened"
  "waitlist_submitted"
  "newsletter_submitted"
  "forecast_generated"
  "forecast_downloaded"
  "file_uploaded"
  "example_dataset_downloaded"
  "account_updated"
  "account_deletion_initiated"
  "contact_sales_clicked"
  "usage_period_changed"
  "video_opened"
  "video_closed"
  "code_copied"
  "theme_toggled"
  "blog_post_clicked"
  "blog_filter_clicked"
  "blog_search"
  "success_story_clicked"
  "industry_card_clicked"
  "careers_clicked"
  "external_link_clicked"
)

echo "Registering ${#EVENTS[@]} event goals for $SITE_ID..."
echo ""

SUCCESS=0
FAILED=0

for event in "${EVENTS[@]}"; do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE_URL" \
    -H "Authorization: Bearer $API_KEY" \
    -H "Content-Type: application/json" \
    -d "{\"site_id\":\"$SITE_ID\",\"goal_type\":\"event\",\"event_name\":\"$event\"}")

  if [ "$STATUS" = "200" ] || [ "$STATUS" = "201" ]; then
    echo "  ✓ $event"
    ((SUCCESS++))
  else
    echo "  ✗ $event (HTTP $STATUS)"
    ((FAILED++))
  fi
done

echo ""
echo "Done: $SUCCESS succeeded, $FAILED failed"
