import { test, expect, DOC_LIBRARIES } from "../fixtures/base";

test("all documentation libraries load without server errors", async ({ request }) => {
  test.setTimeout(120_000);

  const responses = await Promise.all(
    DOC_LIBRARIES.map(async (lib) => {
      const res = await request.get(`/documentation/${lib}`);
      return { lib, status: res.status() };
    })
  );

  for (const { lib, status } of responses) {
    expect
      .soft(status, `${lib} returned ${status}`)
      .toBeLessThan(500);
  }
});
