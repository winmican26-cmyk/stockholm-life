import { createServer, type Server } from "node:http";
import { apiError, apiSuccess, healthDataSchema } from "./api";

export interface HealthServerOptions {
  service: string;
  version: string;
}

/**
 * Tiny HTTP server exposing only GET /healthz. Used by the realtime and worker
 * processes for Fly.io liveness checks.
 */
export function createHealthServer(options: HealthServerOptions): Server {
  return createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    if (req.method === "GET" && path === "/healthz") {
      const data = healthDataSchema.parse({
        status: "ok",
        service: options.service,
        version: options.version,
        timestamp: new Date().toISOString(),
      });
      res.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      });
      res.end(JSON.stringify(apiSuccess(data)));
      return;
    }

    res.writeHead(404, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(apiError("NOT_FOUND", "Route not found")));
  });
}
