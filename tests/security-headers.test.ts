import nextConfig, { createContentSecurityPolicy } from "@/../next.config";

describe("Next.js security headers", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it("sets security headers on every route in production", async () => {
    process.env.NODE_ENV = "production";

    const headerRules = await nextConfig.headers?.();
    const globalRule = headerRules?.find((rule) => rule.source === "/:path*");
    const headers = new Map(
      globalRule?.headers.map((header) => [header.key, header.value]),
    );

    const contentSecurityPolicy = headers.get("Content-Security-Policy");
    expect(contentSecurityPolicy).toContain("frame-ancestors 'none'");
    expect(contentSecurityPolicy).toContain("form-action 'self'");
    expect(contentSecurityPolicy).toContain("script-src 'self' 'unsafe-inline'");
    expect(contentSecurityPolicy).not.toContain("'unsafe-eval'");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Strict-Transport-Security")).toContain(
      "max-age=31536000",
    );
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("skips custom security headers in development", async () => {
    process.env.NODE_ENV = "development";

    await expect(nextConfig.headers?.()).resolves.toEqual([]);
  });

  it("allows eval only in development for React debugging", () => {
    expect(createContentSecurityPolicy(false)).not.toContain("'unsafe-eval'");
    expect(createContentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });
});
