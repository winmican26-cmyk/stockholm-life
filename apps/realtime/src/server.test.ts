import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createRealtimeServer } from "./server";

describe("realtime M0 server", () => {
  it("serves the standard health envelope and 404s unknown routes", async () => {
    const instance = createRealtimeServer({ version: "test" });
    await new Promise<void>((resolve) => instance.httpServer.listen(0, "127.0.0.1", resolve));
    const address = instance.httpServer.address() as AddressInfo;
    try {
      const health = await fetch(`http://127.0.0.1:${address.port}/healthz`);
      expect(health.status).toBe(200);
      const body = (await health.json()) as {
        ok: boolean;
        data: { status: string; service: string; version: string };
      };
      expect(body.ok).toBe(true);
      expect(body.data).toMatchObject({ status: "ok", service: "realtime", version: "test" });

      const missing = await fetch(`http://127.0.0.1:${address.port}/nope`);
      expect(missing.status).toBe(404);
    } finally {
      await instance.close();
    }
  });
});
