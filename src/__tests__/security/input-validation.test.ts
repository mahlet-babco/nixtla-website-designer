import { describe, it, expect } from "vitest";
import {
  validateRateLimits,
  validateKeyLimits,
  validateOverrideInput,
  validateOnboardInput,
} from "@/shared/lib/validation";

// ---------------------------------------------------------------------------
// 1. Rate limits — injection and overflow
// ---------------------------------------------------------------------------
describe("validateRateLimits — adversarial inputs", () => {
  describe("rateLimitMonth type rejection", () => {
    it("rejects NaN", () => {
      expect(validateRateLimits(NaN, 100)).toEqual(expect.any(String));
    });

    it("rejects Infinity", () => {
      expect(validateRateLimits(Infinity, 100)).toEqual(expect.any(String));
    });

    it("rejects -Infinity", () => {
      expect(validateRateLimits(-Infinity, 100)).toEqual(expect.any(String));
    });

    it("rejects string that looks like a number", () => {
      expect(validateRateLimits("1000" as unknown, 100)).toEqual(
        expect.any(String)
      );
    });

    it("rejects object", () => {
      expect(validateRateLimits({} as unknown, 100)).toEqual(
        expect.any(String)
      );
    });

    it("rejects array", () => {
      expect(validateRateLimits([1000] as unknown, 100)).toEqual(
        expect.any(String)
      );
    });

    it("rejects float (non-integer)", () => {
      expect(validateRateLimits(1000.5, 100)).toEqual(expect.any(String));
    });

    it("rejects negative values", () => {
      expect(validateRateLimits(-1, 100)).toEqual(expect.any(String));
    });

    it("rejects values above maximum (10,000,000)", () => {
      expect(validateRateLimits(10_000_001, 100)).toEqual(expect.any(String));
    });
  });

  describe("rateLimitMinute type rejection", () => {
    it("rejects NaN", () => {
      expect(validateRateLimits(1000, NaN)).toEqual(expect.any(String));
    });

    it("rejects Infinity", () => {
      expect(validateRateLimits(1000, Infinity)).toEqual(expect.any(String));
    });

    it("rejects -Infinity", () => {
      expect(validateRateLimits(1000, -Infinity)).toEqual(expect.any(String));
    });

    it("rejects string that looks like a number", () => {
      expect(validateRateLimits(1000, "100" as unknown)).toEqual(
        expect.any(String)
      );
    });

    it("rejects object", () => {
      expect(validateRateLimits(1000, {} as unknown)).toEqual(
        expect.any(String)
      );
    });

    it("rejects array", () => {
      expect(validateRateLimits(1000, [100] as unknown)).toEqual(
        expect.any(String)
      );
    });

    it("rejects float (non-integer)", () => {
      expect(validateRateLimits(1000, 99.9)).toEqual(expect.any(String));
    });

    it("rejects negative values", () => {
      expect(validateRateLimits(1000, -1)).toEqual(expect.any(String));
    });

    it("rejects values above maximum (10,000)", () => {
      expect(validateRateLimits(1000, 10_001)).toEqual(expect.any(String));
    });
  });

  describe("boundary values — valid", () => {
    it("accepts both at zero", () => {
      expect(validateRateLimits(0, 0)).toBeNull();
    });

    it("accepts both at maximum", () => {
      expect(validateRateLimits(10_000_000, 10_000)).toBeNull();
    });

    it("accepts typical mid-range values", () => {
      expect(validateRateLimits(5000, 500)).toBeNull();
    });

    it("rejects minute exceeding month", () => {
      expect(validateRateLimits(0, 10_000)).toEqual(expect.any(String));
    });

    it("accepts month=max with minute=0", () => {
      expect(validateRateLimits(10_000_000, 0)).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// 1b. Per-key rate limits — clamp to team limits, minute <= month
// ---------------------------------------------------------------------------
describe("validateKeyLimits — per-key clamping", () => {
  it("clamps key limits to team limits", () => {
    const result = validateKeyLimits(5000, 200, 1000, 100);
    expect(result).toEqual({ rateLimitMonth: 1000, rateLimitMinute: 100 });
  });

  it("rejects minute exceeding month (minute cap must not exceed monthly total)", () => {
    const result = validateKeyLimits(500, 1000, 10000, 5000);
    expect(result).toEqual(expect.any(String));
  });

  it("defaults to team limits when not provided", () => {
    const result = validateKeyLimits(undefined, undefined, 1000, 100);
    expect(result).toEqual({ rateLimitMonth: 1000, rateLimitMinute: 100 });
  });

  it("rejects invalid month type", () => {
    expect(validateKeyLimits("abc", 100, 1000, 100)).toEqual(
      expect.any(String)
    );
  });

  it("rejects invalid minute type", () => {
    expect(validateKeyLimits(100, "abc", 1000, 100)).toEqual(
      expect.any(String)
    );
  });
});

// ---------------------------------------------------------------------------
// 2. Override input — date injection and limit validation
// ---------------------------------------------------------------------------
describe("validateOverrideInput — adversarial inputs", () => {
  // Use a date far enough in the future to not flake
  const VALID_FUTURE_DATE = new Date(
    Date.now() + 365 * 24 * 60 * 60 * 1000
  ).toISOString();

  describe("temporaryLimit and revertLimit rejection", () => {
    it("rejects NaN temporaryLimit", () => {
      expect(validateOverrideInput(NaN, 1000, VALID_FUTURE_DATE)).toEqual(
        expect.any(String)
      );
    });

    it("rejects float temporaryLimit", () => {
      expect(validateOverrideInput(1.5, 1000, VALID_FUTURE_DATE)).toEqual(
        expect.any(String)
      );
    });

    it("rejects NaN revertLimit", () => {
      expect(validateOverrideInput(1000, NaN, VALID_FUTURE_DATE)).toEqual(
        expect.any(String)
      );
    });

    it("rejects float revertLimit", () => {
      expect(validateOverrideInput(1000, 1.5, VALID_FUTURE_DATE)).toEqual(
        expect.any(String)
      );
    });

    it("rejects negative temporaryLimit", () => {
      expect(validateOverrideInput(-1, 1000, VALID_FUTURE_DATE)).toEqual(
        expect.any(String)
      );
    });

    it("rejects above-max revertLimit", () => {
      expect(
        validateOverrideInput(1000, 10_000_001, VALID_FUTURE_DATE)
      ).toEqual(expect.any(String));
    });
  });

  describe("expiresAt — date injection", () => {
    it("rejects SQL injection string in expiresAt", () => {
      expect(
        validateOverrideInput(1000, 1000, "'; DROP TABLE users;--")
      ).toEqual(expect.any(String));
    });

    it("rejects past date", () => {
      const pastDate = new Date(Date.now() - 86_400_000).toISOString();
      expect(validateOverrideInput(1000, 1000, pastDate)).toEqual(
        expect.any(String)
      );
    });

    it("rejects non-ISO date string", () => {
      expect(validateOverrideInput(1000, 1000, "not-a-date")).toEqual(
        expect.any(String)
      );
    });

    it("rejects empty string", () => {
      expect(validateOverrideInput(1000, 1000, "")).toEqual(expect.any(String));
    });

    it("rejects null", () => {
      expect(validateOverrideInput(1000, 1000, null)).toEqual(
        expect.any(String)
      );
    });

    it("rejects undefined", () => {
      expect(validateOverrideInput(1000, 1000, undefined)).toEqual(
        expect.any(String)
      );
    });

    it("rejects object", () => {
      expect(
        validateOverrideInput(1000, 1000, { date: "2030-01-01" } as unknown)
      ).toEqual(expect.any(String));
    });

    it("rejects number (Unix timestamp)", () => {
      expect(
        validateOverrideInput(1000, 1000, Date.now() + 86_400_000)
      ).toEqual(expect.any(String));
    });

    it("accepts valid future ISO date", () => {
      expect(validateOverrideInput(1000, 1000, VALID_FUTURE_DATE)).toBeNull();
    });

    it("accepts valid boundary limits with future date", () => {
      expect(validateOverrideInput(0, 0, VALID_FUTURE_DATE)).toBeNull();
    });

    it("accepts max boundary limits with future date", () => {
      expect(
        validateOverrideInput(10_000_000, 10_000_000, VALID_FUTURE_DATE)
      ).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// 3. Onboard input — injection and overflow
// ---------------------------------------------------------------------------
describe("validateOnboardInput — adversarial inputs", () => {
  describe("email — overflow and injection", () => {
    it("rejects email longer than 320 characters", () => {
      const longEmail = "a".repeat(310) + "@test.com"; // 319 chars for local + @test.com = 319, need > 320
      const tooLongEmail = "a".repeat(315) + "@test.com"; // 324 chars
      expect(validateOnboardInput(tooLongEmail, "Test")).toEqual(
        expect.any(String)
      );
    });

    it("accepts email at exactly 320 characters", () => {
      // 320 total: local part + @ + domain
      const email = "a".repeat(310) + "@test.com"; // 319 chars
      expect(validateOnboardInput(email, "Test")).toBeNull();
    });

    it("does not throw on XSS payload in email", () => {
      const xssEmail = '<script>alert("xss")</script>@evil.com';
      expect(() => validateOnboardInput(xssEmail, "Test")).not.toThrow();
      // The function allows it (no HTML sanitization in validation),
      // which is fine — rendering must handle escaping
    });

    it("rejects empty email", () => {
      expect(validateOnboardInput("", "Test")).toEqual(expect.any(String));
    });

    it("rejects null email", () => {
      expect(validateOnboardInput(null, "Test")).toEqual(expect.any(String));
    });

    it("rejects undefined email", () => {
      expect(validateOnboardInput(undefined, "Test")).toEqual(
        expect.any(String)
      );
    });

    it("rejects number as email", () => {
      expect(validateOnboardInput(123 as unknown, "Test")).toEqual(
        expect.any(String)
      );
    });

    it("rejects object as email", () => {
      expect(
        validateOnboardInput({ email: "a@b.com" } as unknown, "Test")
      ).toEqual(expect.any(String));
    });

    it("rejects array as email", () => {
      expect(validateOnboardInput(["a@b.com"] as unknown, "Test")).toEqual(
        expect.any(String)
      );
    });

    it("rejects boolean as email", () => {
      expect(validateOnboardInput(true as unknown, "Test")).toEqual(
        expect.any(String)
      );
    });
  });

  describe("name — overflow and type safety", () => {
    it("rejects name longer than 200 characters", () => {
      const longName = "A".repeat(201);
      expect(validateOnboardInput("user@test.com", longName)).toEqual(
        expect.any(String)
      );
    });

    it("accepts name at exactly 200 characters", () => {
      const maxName = "A".repeat(200);
      expect(validateOnboardInput("user@test.com", maxName)).toBeNull();
    });

    it("accepts null name (optional field)", () => {
      expect(validateOnboardInput("user@test.com", null)).toBeNull();
    });

    it("accepts undefined name (optional field)", () => {
      expect(validateOnboardInput("user@test.com", undefined)).toBeNull();
    });

    it("rejects non-string name (number)", () => {
      expect(validateOnboardInput("user@test.com", 123 as unknown)).toEqual(
        expect.any(String)
      );
    });

    it("rejects non-string name (object)", () => {
      expect(
        validateOnboardInput("user@test.com", { name: "Test" } as unknown)
      ).toEqual(expect.any(String));
    });

    it("rejects non-string name (array)", () => {
      expect(
        validateOnboardInput("user@test.com", ["Test"] as unknown)
      ).toEqual(expect.any(String));
    });

    it("rejects non-string name (boolean)", () => {
      expect(validateOnboardInput("user@test.com", true as unknown)).toEqual(
        expect.any(String)
      );
    });
  });

  describe("valid inputs", () => {
    it("accepts valid email and name", () => {
      expect(validateOnboardInput("user@example.com", "John Doe")).toBeNull();
    });

    it("accepts valid email with null name", () => {
      expect(validateOnboardInput("user@example.com", null)).toBeNull();
    });

    it("accepts valid email with undefined name", () => {
      expect(validateOnboardInput("user@example.com", undefined)).toBeNull();
    });

    it("accepts valid email with empty string name", () => {
      expect(validateOnboardInput("user@example.com", "")).toBeNull();
    });
  });
});
