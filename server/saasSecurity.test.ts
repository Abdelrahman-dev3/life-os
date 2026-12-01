import { describe, expect, it } from "vitest";
import { createApiRateLimiter, resetRateLimitBuckets } from "./saasSecurity";

function response() {
  const headers = new Map<string, string>();
  return { headers, statusCode: 200, body: undefined as unknown, setHeader(key: string, value: string) { headers.set(key, value); }, status(code: number) { this.statusCode = code; return this; }, json(body: unknown) { this.body = body; return this; } };
}

describe("SaaS API rate limiting", () => {
  it("allows a bounded request burst then returns 429", () => {
    resetRateLimitBuckets();
    const limiter = createApiRateLimiter({ max: 2, windowMs: 60_000 });
    const req = { ip: "203.0.113.10", socket: { remoteAddress: "203.0.113.10" } } as never;
    const next = () => undefined;
    limiter(req, response() as never, next);
    limiter(req, response() as never, next);
    const limited = response();
    limiter(req, limited as never, next);
    expect(limited.statusCode).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeDefined();
  });
});
