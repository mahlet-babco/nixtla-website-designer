import { test, expect, PUBLIC_PAGES } from "../fixtures/base";

// Turbopack lazy-compiles each page on first request (~3-5s each).
// Under concurrent load from other test files, each page can take 10-20s.
// With 12+ pages sequentially, we need a generous timeout.
test("all public pages load without 500 errors", async ({ request }) => {
  test.setTimeout(300_000);

  for (const path of PUBLIC_PAGES) {
    await test.step(`GET ${path}`, async () => {
      const res = await request.get(path);
      expect
        .soft(res.status(), `${path} returned ${res.status()}`)
        .toBeLessThan(500);
    });
  }
});
