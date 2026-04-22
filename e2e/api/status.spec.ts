import { test, expect } from "../fixtures/base";

test("GET /api/status returns valid JSON with status fields", async ({ request }) => {
  const res = await request.get("/api/status");
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body).toHaveProperty("status");
  expect(body.status).toHaveProperty("indicator");
  expect(body.status).toHaveProperty("description");
});
