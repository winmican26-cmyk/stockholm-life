import { describe, expect, it } from "vitest";
import { getClientIp, isSameOrigin, jsonError, jsonSuccess } from "./http";
import { TURNSTILE_TEST_SECRET_KEY, verifyTurnstile } from "./turnstile";

function requestWith(headers: Record<string, string>): Request {
  return new Request("http://localhost:3000/api/auth/login", { method: "POST", headers });
}

describe("CSRF origin check", () => {
  it("accepts a same-host Origin and rejects missing or foreign origins", () => {
    expect(
      isSameOrigin(requestWith({ host: "localhost:3000", origin: "http://localhost:3000" })),
    ).toBe(true);
    expect(
      isSameOrigin(requestWith({ host: "localhost:3000", origin: "https://evil.example" })),
    ).toBe(false);
    expect(isSameOrigin(requestWith({ host: "localhost:3000" }))).toBe(false);
    expect(isSameOrigin(requestWith({ host: "localhost:3000", origin: "null" }))).toBe(false);
  });

  it("accepts the public host forwarded by a proxy", () => {
    expect(
      isSameOrigin(
        requestWith({
          host: "127.0.0.1:8080",
          "x-forwarded-host": "stockholm.example",
          origin: "https://stockholm.example",
        }),
      ),
    ).toBe(true);
  });

  it("extracts the client IP from proxy headers", () => {
    expect(getClientIp(requestWith({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe(
      "203.0.113.9",
    );
    expect(getClientIp(requestWith({ "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(getClientIp(requestWith({}))).toBe("unknown");
  });
});

describe("JSON envelopes", () => {
  it("emits ok/data and error envelopes with no-store", async () => {
    const ok = jsonSuccess({ a: 1 }, 201);
    expect(ok.status).toBe(201);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    expect(await ok.json()).toEqual({ ok: true, data: { a: 1 } });

    const error = jsonError("NOPE", "Not allowed", 403, "field");
    expect(error.status).toBe(403);
    expect(await error.json()).toEqual({
      ok: false,
      error: { code: "NOPE", message: "Not allowed", field: "field" },
    });
  });
});

describe("Turnstile verification", () => {
  it("bypasses only outside production when no secret is configured", async () => {
    expect(
      await verifyTurnstile({ token: undefined, secretKey: undefined, isProduction: false }),
    ).toBe(true);
    expect(await verifyTurnstile({ token: "tok", secretKey: undefined, isProduction: true })).toBe(
      false,
    );
  });

  it("accepts Cloudflare's test secret only outside production or explicitly allowed", async () => {
    const fetchImpl = (() => {
      throw new Error("network should not be called");
    }) as unknown as typeof fetch;
    expect(
      await verifyTurnstile({
        token: "anything",
        secretKey: TURNSTILE_TEST_SECRET_KEY,
        isProduction: false,
        fetchImpl,
      }),
    ).toBe(true);
    expect(
      await verifyTurnstile({
        token: "",
        secretKey: TURNSTILE_TEST_SECRET_KEY,
        isProduction: false,
        fetchImpl,
      }),
    ).toBe(false);
    expect(
      await verifyTurnstile({
        token: "anything",
        secretKey: TURNSTILE_TEST_SECRET_KEY,
        isProduction: true,
        fetchImpl,
      }),
    ).toBe(false);
    const previous = process.env.TURNSTILE_ALLOW_TEST_SECRET;
    process.env.TURNSTILE_ALLOW_TEST_SECRET = "true";
    try {
      expect(
        await verifyTurnstile({
          token: "anything",
          secretKey: TURNSTILE_TEST_SECRET_KEY,
          isProduction: true,
          fetchImpl,
        }),
      ).toBe(true);
    } finally {
      if (previous === undefined) {
        delete process.env.TURNSTILE_ALLOW_TEST_SECRET;
      } else {
        process.env.TURNSTILE_ALLOW_TEST_SECRET = previous;
      }
    }
  });

  it("verifies real tokens through siteverify and fails closed on errors", async () => {
    const calls: { url: string; body: string }[] = [];
    const okFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), body: String(init?.body ?? "") });
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }) as typeof fetch;
    expect(
      await verifyTurnstile({
        token: "real-token",
        remoteIp: "203.0.113.4",
        secretKey: "real-secret",
        isProduction: true,
        fetchImpl: okFetch,
      }),
    ).toBe(true);
    expect(calls[0]?.url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(calls[0]?.body).toContain("secret=real-secret");
    expect(calls[0]?.body).toContain("response=real-token");
    expect(calls[0]?.body).toContain("remoteip=203.0.113.4");

    const failFetch = (async () =>
      new Response(JSON.stringify({ success: false }), { status: 200 })) as typeof fetch;
    expect(
      await verifyTurnstile({
        token: "bad",
        secretKey: "real-secret",
        isProduction: true,
        fetchImpl: failFetch,
      }),
    ).toBe(false);

    const throwFetch = (async () => {
      throw new Error("down");
    }) as typeof fetch;
    expect(
      await verifyTurnstile({
        token: "tok",
        secretKey: "real-secret",
        isProduction: true,
        fetchImpl: throwFetch,
      }),
    ).toBe(false);
  });
});
