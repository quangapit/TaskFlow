import { createServer } from "node:http";
import nextEnv from "@next/env";
import next from "next";
import { Server } from "socket.io";
import { jwtVerify } from "jose";

const dev = process.env.NODE_ENV !== "production";
nextEnv.loadEnvConfig(process.cwd(), dev);
const hostname = process.env.HOSTNAME || "localhost";
const port = Number(process.env.PORT || 3000);

if (!dev && !process.env.JWT_SECRET?.trim()) {
  throw new Error("JWT_SECRET is required in production");
}

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET?.trim() || "taskflow-dev-secret-do-not-use-in-production",
);

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key) out[key] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

let handle;
const httpServer = createServer((req, res) => handle(req, res));

const app = next({ dev, hostname, port, httpServer });
await app.prepare();
handle = app.getRequestHandler();

const io = new Server(httpServer, {
  serveClient: false,
  cors: { origin: process.env.APP_URL || false, credentials: true },
});

io.use(async (socket, next) => {
  try {
    const token = parseCookies(socket.handshake.headers.cookie)["tf_token"];
    if (!token) throw new Error("missing token");
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (!payload.sub) throw new Error("invalid token");
    socket.data.userId = payload.sub;
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.userId}`);
});

// Route handlers in the same Node process emit through this global.
globalThis.__io = io;

httpServer.listen(port, hostname, () => {
  console.log(`\n  TaskFlow ready on http://${hostname}:${port} (${dev ? "dev" : "production"})\n`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    io.close();
    httpServer.close(() => process.exit(0));
  });
}
