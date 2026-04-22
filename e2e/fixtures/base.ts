export { test, expect } from "@playwright/test";

/** Public pages that should load without auth */
export const PUBLIC_PAGES = [
  "/",
  "/blog",
  "/success-stories",
  "/industries",
  "/company",
  "/ambassadors",
  "/ecosystem",
  "/timegpt-2-waitlist",
  "/genai-waitlist",
  "/book-a-call",
  "/industries/energy",
  "/industries/supply-chain",
  "/industries/financial-markets",
] as const;

/** All success story slugs */
export const SUCCESS_STORY_SLUGS = [
  "microsoft",
  "lyft",
  "darnytsia",
  "bullish",
  "intergrid",
  "eversana",
  "gridstor",
  "oizom",
  "redrink",
  "tradesmith",
  "decathlon",
  "flieber",
  "prudential",
] as const;

/** Dashboard routes protected by AuthGate */
export const DASHBOARD_ROUTES = [
  "/dashboard/api-keys",
  "/dashboard/usage",
  "/dashboard/team",
  "/dashboard/pricing-billing",
  "/dashboard/account",
  "/dashboard/playground",
] as const;

/** Admin routes protected by AdminGate */
export const ADMIN_ROUTES = [
  "/admin",
  "/admin/analytics",
  "/admin/users",
] as const;

/** Documentation libraries */
export const DOC_LIBRARIES = [
  "timegpt",
  "statsforecast",
  "mlforecast",
  "neuralforecast",
  "hierarchicalforecast",
  "coreforecast",
  "datasetsforecast",
  "utilsforecast",
] as const;
