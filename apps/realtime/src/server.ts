import type { Server as HttpServer } from "node:http";
import { createHealthServer } from "@stockholmlife/shared/health-server";
import { Server as SocketIOServer } from "socket.io";

export interface RealtimeServerOptions {
  version: string;
  corsOrigins?: string[];
}

export interface RealtimeServer {
  httpServer: HttpServer;
  io: SocketIOServer;
  close(): Promise<void>;
}

/**
 * M0 skeleton: health endpoint plus an authenticated-ready Socket.IO server.
 * M3 adds session-cookie authentication, location rooms, presence and chat —
 * sockets receive no world data until then.
 */
export function createRealtimeServer(options: RealtimeServerOptions): RealtimeServer {
  const httpServer = createHealthServer({ service: "realtime", version: options.version });
  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    serveClient: false,
    cors:
      options.corsOrigins && options.corsOrigins.length > 0
        ? { origin: options.corsOrigins, credentials: true }
        : undefined,
  });

  io.on("connection", (socket) => {
    socket.emit("server:hello", { worldId: "stockholm-1", protocol: 1 });
  });

  return {
    httpServer,
    io,
    close: async () => {
      await io.close();
      if (httpServer.listening) {
        await new Promise<void>((resolve, reject) => {
          httpServer.close((error) => (error ? reject(error) : resolve()));
        });
      }
    },
  };
}
