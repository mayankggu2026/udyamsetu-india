import { describe, it, expect } from "vitest";
import { createRateLimiter, isValidDeskKey, redactTicket } from "../../server/guards.ts";

describe("rate limiter", () => {
  it("allows up to max then blocks, then resets after the window", () => {
    let t = 1000;
    const check = createRateLimiter({ windowMs: 60_000, max: 3, now: () => t });
    expect(check("a").allowed).toBe(true);
    expect(check("a").allowed).toBe(true);
    expect(check("a").allowed).toBe(true);
    const blocked = check("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(check("b").allowed).toBe(true); // other callers unaffected
    t += 60_001;
    expect(check("a").allowed).toBe(true);
  });
});

describe("expert desk key", () => {
  it("is closed when no key is configured", () => {
    expect(isValidDeskKey("anything", undefined)).toBe(false);
    expect(isValidDeskKey("", "")).toBe(false);
  });
  it("accepts only the exact key", () => {
    expect(isValidDeskKey("secret-1", "secret-1")).toBe(true);
    expect(isValidDeskKey("secret-2", "secret-1")).toBe(false);
    expect(isValidDeskKey("secret", "secret-1")).toBe(false);
    expect(isValidDeskKey(undefined, "secret-1")).toBe(false);
  });
});

describe("ticket privacy", () => {
  const t = { ownerId: "u1", phone: "9811000000", assignedExpertEmail: "e@x.in", topic: "loan" };
  it("hides phone from other visitors", () => {
    const r = redactTicket(t, "u2", false);
    expect(r.phone).toBe("");
    expect(r.assignedExpertEmail).toBe("");
    expect(r.topic).toBe("loan");
  });
  it("shows phone to the owner and to the verified desk", () => {
    expect(redactTicket(t, "u1", false).phone).toBe("9811000000");
    expect(redactTicket(t, null, true).phone).toBe("9811000000");
  });
  it("hides phone when viewer is unknown", () => {
    expect(redactTicket(t, null, false).phone).toBe("");
  });
});
