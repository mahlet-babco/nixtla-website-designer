// ── Constants ────────────────────────────────────────────────────────────────

const MAX_RATE_LIMIT_MONTH = 10_000_000;
const MAX_RATE_LIMIT_MINUTE = 10_000;
const MAX_NAME_LENGTH = 200;
const MAX_EMAIL_LENGTH = 320;
const MAX_EVENT_NAME_LENGTH = 100;
const MAX_URL_LENGTH = 2000;
const MAX_LOG_ID_LENGTH = 100;
const MAX_SEARCH_LENGTH = 200;
const MAX_LOG_PROPERTIES_KEYS = 50;
const MAX_CHAT_MESSAGES = 200;
const MAX_FORECAST_HORIZON = 1_000;
const MAX_FINETUNE_STEPS = 1_000;
const MAX_CONFIDENCE_LEVEL = 99;
const MIN_CONFIDENCE_LEVEL = 1;
const MAX_SERIES_LENGTH = 10_000_000;
const MAX_CROSS_VALIDATION_WINDOWS = 50;
const MAX_SANDBOX_CODE_LENGTH = 50_000;
/** Maximum CSV file size accepted by the playground forecast endpoint (10 MB). */
export const MAX_UPLOAD_FILE_SIZE = 10 * 1024 * 1024;
/** Maximum raw file content string length accepted by the chat endpoint (5 MB). */
export const MAX_RAW_FILE_CONTENT_LENGTH = 5 * 1024 * 1024;
/** Maximum number of values in a fileData.values array accepted by the chat endpoint. */
export const MAX_FILE_DATA_VALUES = 1_000_000;

// ── Primitive validators ─────────────────────────────────────────────────────

/**
 * Validate a UUID v4 string (used for user IDs, key IDs, team IDs, override IDs).
 * Returns null if valid, error message otherwise.
 */
export function validateUUID(value: unknown, fieldName = "id"): string | null {
  if (!value || typeof value !== "string") {
    return `${fieldName} is required`;
  }
  // Standard UUID v4 pattern plus Supabase-style UUIDs
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(value)) {
    return `${fieldName} must be a valid UUID`;
  }
  return null;
}

/**
 * Validate a numeric ID (bigint-style, used for users table).
 * Accepts string representations of positive integers.
 * Returns null if valid, error message otherwise.
 */
export function validateNumericId(
  value: unknown,
  fieldName = "id"
): string | null {
  if (!value || typeof value !== "string") {
    return `${fieldName} is required`;
  }
  if (!/^\d+$/.test(value)) {
    return `${fieldName} must be a valid numeric ID`;
  }
  return null;
}

/**
 * Validate a non-empty trimmed string with a max length.
 */
export function validateRequiredString(
  value: unknown,
  fieldName: string,
  maxLength: number = MAX_NAME_LENGTH
): string | null {
  if (!value || typeof value !== "string") {
    return `${fieldName} is required`;
  }
  if (!value.trim()) {
    return `${fieldName} must be a non-empty string`;
  }
  if (value.length > maxLength) {
    return `${fieldName} must be at most ${maxLength} characters`;
  }
  return null;
}

/**
 * Validate a positive integer within a range.
 */
export function validatePositiveInt(
  value: unknown,
  fieldName: string,
  max: number = Number.MAX_SAFE_INTEGER
): string | null {
  if (typeof value !== "number") {
    return `${fieldName} must be a number`;
  }
  if (!Number.isInteger(value)) {
    return `${fieldName} must be an integer`;
  }
  if (value < 1) {
    return `${fieldName} must be at least 1`;
  }
  if (value > max) {
    return `${fieldName} must be at most ${max}`;
  }
  return null;
}

// ── Existing validators (unchanged) ──────────────────────────────────────────

export function validateRateLimits(
  rateLimitMonth: unknown,
  rateLimitMinute: unknown
): string | null {
  if (typeof rateLimitMonth !== "number") {
    return "rateLimitMonth must be a number";
  }
  if (!Number.isInteger(rateLimitMonth)) {
    return "rateLimitMonth must be an integer";
  }
  if (rateLimitMonth < 0 || rateLimitMonth > MAX_RATE_LIMIT_MONTH) {
    return `rateLimitMonth must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (typeof rateLimitMinute !== "number") {
    return "rateLimitMinute must be a number";
  }
  if (!Number.isInteger(rateLimitMinute)) {
    return "rateLimitMinute must be an integer";
  }
  if (rateLimitMinute < 0 || rateLimitMinute > MAX_RATE_LIMIT_MINUTE) {
    return `rateLimitMinute must be between 0 and ${MAX_RATE_LIMIT_MINUTE}`;
  }

  if (rateLimitMinute > rateLimitMonth) {
    return "rateLimitMinute cannot exceed rateLimitMonth";
  }

  return null;
}

export function validateOverrideInput(
  temporaryLimit: unknown,
  revertLimit: unknown,
  expiresAt: unknown
): string | null {
  if (typeof temporaryLimit !== "number") {
    return "temporaryLimit must be a number";
  }
  if (!Number.isInteger(temporaryLimit)) {
    return "temporaryLimit must be an integer";
  }
  if (temporaryLimit < 0 || temporaryLimit > MAX_RATE_LIMIT_MONTH) {
    return `temporaryLimit must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (typeof revertLimit !== "number") {
    return "revertLimit must be a number";
  }
  if (!Number.isInteger(revertLimit)) {
    return "revertLimit must be an integer";
  }
  if (revertLimit < 0 || revertLimit > MAX_RATE_LIMIT_MONTH) {
    return `revertLimit must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (!expiresAt || typeof expiresAt !== "string") {
    return "expiresAt is required";
  }

  const date = new Date(expiresAt);
  if (isNaN(date.getTime())) {
    return "expiresAt must be a valid ISO date";
  }
  if (date.getTime() <= Date.now()) {
    return "expiresAt must be in the future";
  }

  return null;
}

/**
 * Validate and clamp per-key rate limits against team limits.
 * Returns the clamped values or an error string.
 */
export function validateKeyLimits(
  rateLimitMonth: unknown,
  rateLimitMinute: unknown,
  teamLimitMonth: number,
  teamLimitMinute: number
): { rateLimitMonth: number; rateLimitMinute: number } | string {
  // Default to team limits if not provided
  const month = rateLimitMonth ?? teamLimitMonth;
  const minute = rateLimitMinute ?? teamLimitMinute;

  if (
    typeof month !== "number" ||
    !Number.isInteger(month) ||
    month < 0 ||
    month > MAX_RATE_LIMIT_MONTH
  ) {
    return `rateLimitMonth must be an integer between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }
  if (
    typeof minute !== "number" ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > MAX_RATE_LIMIT_MINUTE
  ) {
    return `rateLimitMinute must be an integer between 0 and ${MAX_RATE_LIMIT_MINUTE}`;
  }

  const clampedMonth = Math.min(month, teamLimitMonth);
  const clampedMinute = Math.min(minute, teamLimitMinute);

  if (clampedMinute > clampedMonth) {
    return "rateLimitMinute cannot exceed rateLimitMonth";
  }

  return {
    rateLimitMonth: clampedMonth,
    rateLimitMinute: clampedMinute,
  };
}

export function validateOnboardInput(
  email: unknown,
  name: unknown
): string | null {
  if (!email || typeof email !== "string") {
    return "Email is required";
  }
  if (email.length > MAX_EMAIL_LENGTH) {
    return `Email must be at most ${MAX_EMAIL_LENGTH} characters`;
  }

  if (name !== null && name !== undefined) {
    if (typeof name !== "string") {
      return "Name must be a string";
    }
    if (name.length > MAX_NAME_LENGTH) {
      return `Name must be at most ${MAX_NAME_LENGTH} characters`;
    }
  }

  return null;
}

// ── Analytics period validator ───────────────────────────────────────────────

const VALID_ANALYTICS_PERIODS = ["day", "7d", "30d", "3mo"] as const;
export type AnalyticsPeriod = (typeof VALID_ANALYTICS_PERIODS)[number];

/**
 * Validate the `period` query param for analytics endpoints.
 * Returns the validated period or the default ("30d") if not provided.
 * Returns an error string if the value is invalid.
 */
export function validateAnalyticsPeriod(
  value: string | null
): AnalyticsPeriod | string {
  if (!value) return "30d";
  if (VALID_ANALYTICS_PERIODS.includes(value as AnalyticsPeriod)) {
    return value as AnalyticsPeriod;
  }
  return `period must be one of: ${VALID_ANALYTICS_PERIODS.join(", ")}`;
}

// ── Usage period validator ───────────────────────────────────────────────────

const VALID_USAGE_PERIODS = ["daily", "weekly", "monthly"] as const;
export type UsagePeriodValue = (typeof VALID_USAGE_PERIODS)[number];

/**
 * Validate the `period` query param for usage endpoints.
 */
export function validateUsagePeriod(
  value: string | null
): UsagePeriodValue | string {
  if (!value) return "monthly";
  if (VALID_USAGE_PERIODS.includes(value as UsagePeriodValue)) {
    return value as UsagePeriodValue;
  }
  return `period must be one of: ${VALID_USAGE_PERIODS.join(", ")}`;
}

// ── Pagination validator ─────────────────────────────────────────────────────

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

/**
 * Validate and sanitize pagination parameters from URL search params.
 * Returns validated params or an error string.
 */
export function validatePaginationParams(
  pageStr: string | null,
  limitStr: string | null,
  maxLimit: number = 100,
  defaultLimit: number = 25
): PaginationParams | string {
  const page = parseInt(pageStr || "1", 10);
  const limit = parseInt(limitStr || String(defaultLimit), 10);

  if (isNaN(page) || page < 1) {
    return "page must be a positive integer";
  }
  if (page > 10_000) {
    return "page must be at most 10000";
  }
  if (isNaN(limit) || limit < 1) {
    return "limit must be a positive integer";
  }
  if (limit > maxLimit) {
    return `limit must be at most ${maxLimit}`;
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

// ── Search query validator ───────────────────────────────────────────────────

/**
 * Validate and sanitize a search query string for use in database ILIKE queries.
 * Strips ILIKE wildcards and PostgREST-dangerous characters.
 * Returns the sanitized string (may be empty if all chars were stripped).
 */
export function validateSearchQuery(
  value: string | null
): { sanitized: string } | string {
  if (!value) return { sanitized: "" };
  if (value.length > MAX_SEARCH_LENGTH) {
    return `search must be at most ${MAX_SEARCH_LENGTH} characters`;
  }
  // Strip ILIKE wildcards (% _) and PostgREST delimiters (commas, parentheses, backslashes, quotes)
  const sanitized = value.replace(/[\\%_,()"']/g, "");
  return { sanitized };
}

// ── Sort parameter validator ─────────────────────────────────────────────────

/**
 * Validate a sort column against an allow-list.
 * Returns the validated column or the default.
 */
export function validateSortParam(
  value: string | null,
  allowedColumns: readonly string[],
  defaultColumn: string
): string {
  if (!value) return defaultColumn;
  return allowedColumns.includes(value) ? value : defaultColumn;
}

/**
 * Validate a sort order parameter.
 * Returns true for ascending, false for descending.
 */
export function validateSortOrder(value: string | null): boolean {
  return value === "asc";
}

// ── Admin test-key validator ─────────────────────────────────────────────────

const VALID_TEST_KEY_MODES = ["validate", "forecast"] as const;
type TestKeyMode = (typeof VALID_TEST_KEY_MODES)[number];

/**
 * Validate the body for the admin test-key endpoint.
 */
export function validateTestKeyInput(
  keyId: unknown,
  mode: unknown
): string | null {
  if (!keyId) {
    return "keyId is required";
  }
  // keyId can be string or number (DB ID)
  if (typeof keyId !== "string" && typeof keyId !== "number") {
    return "keyId must be a string or number";
  }
  if (typeof keyId === "string" && keyId.length > 200) {
    return "keyId is too long";
  }

  if (mode !== undefined && mode !== null) {
    if (typeof mode !== "string") {
      return "mode must be a string";
    }
    if (!VALID_TEST_KEY_MODES.includes(mode as TestKeyMode)) {
      return `mode must be one of: ${VALID_TEST_KEY_MODES.join(", ")}`;
    }
  }

  return null;
}

// ── Admin key management validators ──────────────────────────────────────────

/**
 * Validate the body for creating an admin key (POST admin/users/[id]/keys).
 */
export function validateAdminKeyCreateInput(name: unknown): string | null {
  return validateRequiredString(name, "name", MAX_NAME_LENGTH);
}

/**
 * Validate the body for updating an admin key (PATCH admin/users/[id]/keys).
 */
export function validateAdminKeyUpdateInput(
  keyId: unknown,
  name: unknown,
  status: unknown
): string | null {
  if (!keyId) {
    return "keyId is required";
  }
  if (typeof keyId !== "string" && typeof keyId !== "number") {
    return "keyId must be a string or number";
  }

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return "name must be a non-empty string";
    }
    if (name.length > MAX_NAME_LENGTH) {
      return `name must be at most ${MAX_NAME_LENGTH} characters`;
    }
  }

  if (status !== undefined) {
    if (!["active", "inactive"].includes(status as string)) {
      return "status must be 'active' or 'inactive'";
    }
  }

  if (name === undefined && status === undefined) {
    return "No valid fields to update";
  }

  return null;
}

// ── Stripe delete confirmation validator ─────────────────────────────────────

/**
 * Validate the confirmation body for the Stripe DELETE endpoint.
 */
export function validateStripeDeleteConfirmation(
  confirm: unknown
): string | null {
  if (confirm !== "delete") {
    return 'Confirmation required: body must contain { confirm: "delete" }';
  }
  return null;
}

// ── Chat message validator ───────────────────────────────────────────────────

/**
 * Validate the body for the chat endpoint.
 */
export function validateChatInput(
  messages: unknown,
  apiKeyId: unknown,
  rawFileContent?: unknown,
  fileData?: unknown
): string | null {
  if (!apiKeyId || typeof apiKeyId !== "string") {
    return "apiKeyId is required";
  }
  if (apiKeyId.length > 200) {
    return "apiKeyId is too long";
  }

  if (!Array.isArray(messages)) {
    return "messages must be an array";
  }
  if (messages.length === 0) {
    return "messages must not be empty";
  }
  if (messages.length > MAX_CHAT_MESSAGES) {
    return `messages must have at most ${MAX_CHAT_MESSAGES} items`;
  }

  // Validate each message has at minimum a role
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (!msg || typeof msg !== "object") {
      return `messages[${i}] must be an object`;
    }
    if (!("role" in msg) || typeof msg.role !== "string") {
      return `messages[${i}].role is required and must be a string`;
    }
  }

  if (rawFileContent !== undefined && rawFileContent !== null) {
    if (typeof rawFileContent !== "string") {
      return "rawFileContent must be a string";
    }
    if (rawFileContent.length > MAX_RAW_FILE_CONTENT_LENGTH) {
      return `rawFileContent must be at most ${MAX_RAW_FILE_CONTENT_LENGTH} characters`;
    }
  }

  if (fileData !== undefined && fileData !== null) {
    if (typeof fileData !== "object" || Array.isArray(fileData)) {
      return "fileData must be an object";
    }
    const fd = fileData as Record<string, unknown>;
    if (Array.isArray(fd.values) && fd.values.length > MAX_FILE_DATA_VALUES) {
      return `fileData.values must have at most ${MAX_FILE_DATA_VALUES} entries`;
    }
  }

  return null;
}

// ── HubSpot event validator ──────────────────────────────────────────────────

const ALLOWED_HUBSPOT_EVENTS = new Set([
  "call_booked",
  "waitlist_submitted",
  "newsletter_subscribed",
  "playground_used",
  "api_key_created",
]);

/**
 * Validate the body for the HubSpot tracking endpoint.
 */
export function validateHubspotTrackInput(
  eventName: unknown,
  email: unknown,
  properties: unknown
): string | null {
  if (!eventName || typeof eventName !== "string") {
    return "eventName is required";
  }
  if (eventName.length > MAX_EVENT_NAME_LENGTH) {
    return `eventName must be at most ${MAX_EVENT_NAME_LENGTH} characters`;
  }
  if (!ALLOWED_HUBSPOT_EVENTS.has(eventName)) {
    return "Unknown event name";
  }

  if (email !== undefined && email !== null) {
    if (typeof email !== "string") {
      return "email must be a string";
    }
    if (email.length > MAX_EMAIL_LENGTH) {
      return `email must be at most ${MAX_EMAIL_LENGTH} characters`;
    }
  }

  if (properties !== undefined && properties !== null) {
    if (typeof properties !== "object" || Array.isArray(properties)) {
      return "properties must be an object";
    }
    if (Object.keys(properties as object).length > MAX_LOG_PROPERTIES_KEYS) {
      return `properties must have at most ${MAX_LOG_PROPERTIES_KEYS} keys`;
    }
  }

  return null;
}

// ── Logs validator ───────────────────────────────────────────────────────────

/**
 * Allowed analytics event names for the public /api/logs endpoint.
 * Restricting to a known set prevents arbitrary data injection into the logs table.
 */
const ALLOWED_LOG_EVENTS = new Set([
  // Auto-tracked / generic
  "page_view",
  "$pageview",
  "click",
  "nav_click",
  "link_click",
  "button_click",
  "section_view",
  "form_submit",
  "outbound_link_click",
  // Auth lifecycle
  "signup",
  "login",
  "logout",
  "identify",
  "user_onboarded",
  "signup_started",
  "login_started",
  // CTA & navigation
  "cta_click",
  "nav_link_clicked",
  "footer_link_clicked",
  "social_link_clicked",
  "contact_sales_clicked",
  "careers_clicked",
  "external_link_clicked",
  // API key management
  "api_key_created",
  "key_created",
  "api_key_deleted",
  "key_deleted",
  "key_updated",
  "rate_limit_changed",
  "override_scheduled",
  // Marketing & conversion
  "call_booked",
  "waitlist_opened",
  "waitlist_submitted",
  "newsletter_subscribed",
  "newsletter_submitted",
  "free_trial_page_view",
  // Playground / forecast
  "playground_used",
  "demo_started",
  "forecast_generated",
  "forecast_downloaded",
  "file_uploaded",
  "example_dataset_downloaded",
  // Content engagement
  "pricing_viewed",
  "blog_post_viewed",
  "blog_post_clicked",
  "blog_filter_clicked",
  "blog_search",
  "docs_viewed",
  "success_story_clicked",
  "industry_card_clicked",
  "carousel_navigated",
  "video_opened",
  "video_closed",
  "code_copied",
  "theme_toggled",
  "feature_clicked",
  // Account management
  "account_updated",
  "account_deletion_initiated",
  "usage_period_changed",
  // Errors & diagnostics
  "client_error",
  "runtime_error",
  "page_not_found",
  // Session tracking
  "session_start",
  // Admin actions (internal tooling)
  "admin_action",
  // Consent & preferences
  "cookie_consent",
  // Asset & content interactions
  "asset_download",
  "navigation_click",
]);

/**
 * Validate the body for the logs endpoint.
 */
export function validateLogInput(
  event: unknown,
  properties: unknown,
  pageUrl: unknown,
  referrer: unknown,
  userId: unknown,
  anonymousId: unknown
): string | null {
  if (!event || typeof event !== "string") {
    return "event is required";
  }
  if (event.length > MAX_EVENT_NAME_LENGTH) {
    return `event must be at most ${MAX_EVENT_NAME_LENGTH} characters`;
  }
  if (!ALLOWED_LOG_EVENTS.has(event)) {
    return "Unknown event name";
  }

  if (properties !== undefined && properties !== null) {
    if (typeof properties !== "object" || Array.isArray(properties)) {
      return "properties must be an object";
    }
    if (Object.keys(properties as object).length > MAX_LOG_PROPERTIES_KEYS) {
      return `properties must have at most ${MAX_LOG_PROPERTIES_KEYS} keys`;
    }
  }

  if (pageUrl !== undefined && pageUrl !== null) {
    if (typeof pageUrl !== "string") {
      return "page_url must be a string";
    }
    if (pageUrl.length > MAX_URL_LENGTH) {
      return `page_url must be at most ${MAX_URL_LENGTH} characters`;
    }
  }

  if (referrer !== undefined && referrer !== null) {
    if (typeof referrer !== "string") {
      return "referrer must be a string";
    }
    if (referrer.length > MAX_URL_LENGTH) {
      return `referrer must be at most ${MAX_URL_LENGTH} characters`;
    }
  }

  if (userId !== undefined && userId !== null) {
    if (typeof userId !== "string") {
      return "user_id must be a string";
    }
    if (userId.length > MAX_LOG_ID_LENGTH) {
      return `user_id must be at most ${MAX_LOG_ID_LENGTH} characters`;
    }
  }

  if (anonymousId !== undefined && anonymousId !== null) {
    if (typeof anonymousId !== "string") {
      return "anonymous_id must be a string";
    }
    if (anonymousId.length > MAX_LOG_ID_LENGTH) {
      return `anonymous_id must be at most ${MAX_LOG_ID_LENGTH} characters`;
    }
  }

  return null;
}

// ── Playground forecast validator ────────────────────────────────────────────

const VALID_FORECAST_MODELS = ["timegpt-1", "timegpt-1-long-horizon"] as const;
const VALID_FREQUENCIES = [
  "T",
  "H",
  "D",
  "W",
  "M",
  "MS",
  "Q",
  "QS",
  "Y",
  "YS",
] as const;
const VALID_LOSS_FUNCTIONS = [
  "default",
  "mae",
  "mse",
  "rmse",
  "mape",
  "smape",
] as const;

/**
 * Validate the API key format (must be a non-empty string with `nixak-` prefix).
 */
export function validateApiKeyFormat(apiKey: unknown): string | null {
  if (!apiKey || typeof apiKey !== "string") {
    return "apiKey is required";
  }
  if (apiKey.length < 6 || apiKey.length > 200) {
    return "apiKey has invalid length";
  }
  // Allow nixak- prefixed keys and legacy formats
  if (!/^[a-zA-Z0-9_-]/.test(apiKey)) {
    return "apiKey contains invalid characters";
  }
  return null;
}

/**
 * Validate the playground forecast form data inputs.
 */
export function validatePlaygroundForecastInput(input: {
  apiKey: unknown;
  model: unknown;
  horizon: unknown;
  frequency: unknown;
  confidenceLevel: unknown;
  finetuneSteps: unknown;
  finetuneDepth: unknown;
  lossFunction: unknown;
  idColumn: unknown;
  timeColumn: unknown;
  targetColumn: unknown;
}): string | null {
  const keyError = validateApiKeyFormat(input.apiKey);
  if (keyError) return keyError;

  if (
    input.model !== undefined &&
    input.model !== null &&
    typeof input.model === "string" &&
    input.model.length > 0
  ) {
    if (
      !VALID_FORECAST_MODELS.includes(
        input.model as (typeof VALID_FORECAST_MODELS)[number]
      )
    ) {
      return `model must be one of: ${VALID_FORECAST_MODELS.join(", ")}`;
    }
  }

  const horizon =
    typeof input.horizon === "string"
      ? parseInt(input.horizon, 10)
      : input.horizon;
  if (horizon !== undefined && horizon !== null) {
    if (typeof horizon !== "number" || isNaN(horizon)) {
      return "horizon must be a number";
    }
    if (
      !Number.isInteger(horizon) ||
      horizon < 1 ||
      horizon > MAX_FORECAST_HORIZON
    ) {
      return `horizon must be an integer between 1 and ${MAX_FORECAST_HORIZON}`;
    }
  }

  if (
    input.frequency !== undefined &&
    input.frequency !== null &&
    typeof input.frequency === "string" &&
    input.frequency.length > 0
  ) {
    if (
      !VALID_FREQUENCIES.includes(
        input.frequency.toUpperCase() as (typeof VALID_FREQUENCIES)[number]
      )
    ) {
      return `frequency must be one of: ${VALID_FREQUENCIES.join(", ")}`;
    }
  }

  const confidenceLevel =
    typeof input.confidenceLevel === "string"
      ? parseInt(input.confidenceLevel, 10)
      : input.confidenceLevel;
  if (confidenceLevel !== undefined && confidenceLevel !== null) {
    if (typeof confidenceLevel !== "number" || isNaN(confidenceLevel)) {
      return "confidenceLevel must be a number";
    }
    if (
      !Number.isInteger(confidenceLevel) ||
      confidenceLevel < MIN_CONFIDENCE_LEVEL ||
      confidenceLevel > MAX_CONFIDENCE_LEVEL
    ) {
      return `confidenceLevel must be an integer between ${MIN_CONFIDENCE_LEVEL} and ${MAX_CONFIDENCE_LEVEL}`;
    }
  }

  const finetuneSteps =
    typeof input.finetuneSteps === "string"
      ? parseInt(input.finetuneSteps, 10)
      : input.finetuneSteps;
  if (
    finetuneSteps !== undefined &&
    finetuneSteps !== null &&
    !isNaN(finetuneSteps as number)
  ) {
    if (
      typeof finetuneSteps !== "number" ||
      finetuneSteps < 0 ||
      finetuneSteps > MAX_FINETUNE_STEPS
    ) {
      return `finetuneSteps must be between 0 and ${MAX_FINETUNE_STEPS}`;
    }
  }

  const finetuneDepth =
    typeof input.finetuneDepth === "string"
      ? parseInt(input.finetuneDepth, 10)
      : input.finetuneDepth;
  if (
    finetuneDepth !== undefined &&
    finetuneDepth !== null &&
    !isNaN(finetuneDepth as number)
  ) {
    if (
      typeof finetuneDepth !== "number" ||
      finetuneDepth < 1 ||
      finetuneDepth > 10
    ) {
      return "finetuneDepth must be between 1 and 10";
    }
  }

  if (
    input.lossFunction !== undefined &&
    input.lossFunction !== null &&
    typeof input.lossFunction === "string" &&
    input.lossFunction.length > 0
  ) {
    if (
      !VALID_LOSS_FUNCTIONS.includes(
        input.lossFunction as (typeof VALID_LOSS_FUNCTIONS)[number]
      )
    ) {
      return `lossFunction must be one of: ${VALID_LOSS_FUNCTIONS.join(", ")}`;
    }
  }

  // Column names: just check they are strings and not too long
  for (const [key, val] of [
    ["idColumn", input.idColumn],
    ["timeColumn", input.timeColumn],
    ["targetColumn", input.targetColumn],
  ] as const) {
    if (val !== undefined && val !== null) {
      if (typeof val !== "string") {
        return `${key} must be a string`;
      }
      if (val.length > 200) {
        return `${key} must be at most 200 characters`;
      }
    }
  }

  return null;
}

// ── Sandbox validator ────────────────────────────────────────────────────────

const VALID_SANDBOX_ENDPOINTS = ["transform", "run"] as const;
type SandboxEndpoint = (typeof VALID_SANDBOX_ENDPOINTS)[number];

/**
 * Validate the sandbox endpoint query param and body.
 */
export function validateSandboxInput(
  endpoint: unknown,
  body: unknown
): string | null {
  if (!endpoint || typeof endpoint !== "string") {
    return "endpoint query parameter is required";
  }
  if (!VALID_SANDBOX_ENDPOINTS.includes(endpoint as SandboxEndpoint)) {
    return `endpoint must be one of: ${VALID_SANDBOX_ENDPOINTS.join(", ")}`;
  }

  if (!body || typeof body !== "object") {
    return "Request body is required";
  }

  const b = body as Record<string, unknown>;
  if (b.code !== undefined) {
    if (typeof b.code !== "string") {
      return "code must be a string";
    }
    if (b.code.length > MAX_SANDBOX_CODE_LENGTH) {
      return `code must be at most ${MAX_SANDBOX_CODE_LENGTH} characters`;
    }
  }

  return null;
}

// ── TimeGPT forecast proxy validator ─────────────────────────────────────────

/**
 * Validate the body for the TimeGPT forecast proxy endpoint.
 */
export function validateTimegptForecastInput(input: {
  apiKey: unknown;
  series: unknown;
  freq: unknown;
  h: unknown;
  model: unknown;
  level?: unknown;
  finetune_steps?: unknown;
}): string | null {
  const keyError = validateApiKeyFormat(input.apiKey);
  if (keyError) return keyError;

  if (!input.series || typeof input.series !== "object") {
    return "series is required and must be an object";
  }
  const series = input.series as Record<string, unknown>;
  if (!Array.isArray(series.y)) {
    return "series.y is required and must be an array";
  }
  if (series.y.length === 0) {
    return "series.y must not be empty";
  }
  if (series.y.length > MAX_SERIES_LENGTH) {
    return `series.y must have at most ${MAX_SERIES_LENGTH} values`;
  }
  if (!Array.isArray(series.sizes)) {
    return "series.sizes is required and must be an array";
  }

  if (!input.freq || typeof input.freq !== "string") {
    return "freq is required";
  }

  if (!input.h || typeof input.h !== "number") {
    return "h is required and must be a number";
  }
  if (
    !Number.isInteger(input.h) ||
    input.h < 1 ||
    input.h > MAX_FORECAST_HORIZON
  ) {
    return `h must be an integer between 1 and ${MAX_FORECAST_HORIZON}`;
  }

  if (!input.model || typeof input.model !== "string") {
    return "model is required";
  }
  if (
    !VALID_FORECAST_MODELS.includes(
      input.model as (typeof VALID_FORECAST_MODELS)[number]
    )
  ) {
    return `model must be one of: ${VALID_FORECAST_MODELS.join(", ")}`;
  }

  if (input.level !== undefined && input.level !== null) {
    if (!Array.isArray(input.level)) {
      return "level must be an array";
    }
    for (const l of input.level) {
      if (
        typeof l !== "number" ||
        l < MIN_CONFIDENCE_LEVEL ||
        l > MAX_CONFIDENCE_LEVEL
      ) {
        return `Each level value must be a number between ${MIN_CONFIDENCE_LEVEL} and ${MAX_CONFIDENCE_LEVEL}`;
      }
    }
  }

  if (input.finetune_steps !== undefined && input.finetune_steps !== null) {
    if (typeof input.finetune_steps !== "number") {
      return "finetune_steps must be a number";
    }
    if (input.finetune_steps < 0 || input.finetune_steps > MAX_FINETUNE_STEPS) {
      return `finetune_steps must be between 0 and ${MAX_FINETUNE_STEPS}`;
    }
  }

  return null;
}

// ── TimeGPT cross-validation proxy validator ─────────────────────────────────

/**
 * Validate the body for the TimeGPT cross-validation proxy endpoint.
 */
export function validateTimegptCrossValidationInput(input: {
  apiKey: unknown;
  series: unknown;
  freq: unknown;
  h: unknown;
  model: unknown;
  n_windows: unknown;
  level?: unknown;
}): string | null {
  // Reuse forecast validation for common fields
  const forecastError = validateTimegptForecastInput({
    apiKey: input.apiKey,
    series: input.series,
    freq: input.freq,
    h: input.h,
    model: input.model,
    level: input.level,
  });
  if (forecastError) return forecastError;

  if (!input.n_windows || typeof input.n_windows !== "number") {
    return "n_windows is required and must be a number";
  }
  if (
    !Number.isInteger(input.n_windows) ||
    input.n_windows < 1 ||
    input.n_windows > MAX_CROSS_VALIDATION_WINDOWS
  ) {
    return `n_windows must be an integer between 1 and ${MAX_CROSS_VALIDATION_WINDOWS}`;
  }

  return null;
}

// ── User key management validators ───────────────────────────────────────────

/**
 * Validate the body for creating a user API key (POST /api/keys).
 */
export function validateUserKeyCreateInput(
  teamId: unknown,
  name: unknown
): string | null {
  if (
    teamId === null ||
    teamId === undefined ||
    teamId === "" ||
    (typeof teamId !== "string" && typeof teamId !== "number") ||
    (typeof teamId === "number" && (!Number.isInteger(teamId) || teamId <= 0))
  ) {
    return "teamId is required";
  }

  return validateRequiredString(name, "name", MAX_NAME_LENGTH);
}

/**
 * Validate the body for updating a user API key (PATCH /api/keys/[id]).
 */
export function validateUserKeyUpdateInput(
  name: unknown,
  rateLimitMonth: unknown,
  rateLimitMinute: unknown
): string | null {
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return "name must be a non-empty string";
    }
    if (name.length > MAX_NAME_LENGTH) {
      return `name must be at most ${MAX_NAME_LENGTH} characters`;
    }
  }

  if (
    name === undefined &&
    rateLimitMonth === undefined &&
    rateLimitMinute === undefined
  ) {
    return "No valid fields to update";
  }

  return null;
}

// ── Key status validator ─────────────────────────────────────────────────────

const VALID_KEY_STATUSES = ["active", "inactive"] as const;

/**
 * Validate a key status value.
 */
export function validateKeyStatus(status: unknown): string | null {
  if (typeof status !== "string") {
    return "status must be a string";
  }
  if (
    !VALID_KEY_STATUSES.includes(status as (typeof VALID_KEY_STATUSES)[number])
  ) {
    return "status must be 'active' or 'inactive'";
  }
  return null;
}
