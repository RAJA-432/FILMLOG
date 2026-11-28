/**
 * Runs the backend and frontend dev servers together.
 *
 *   npm run dev
 *
 * Ctrl+C stops both. No extra dependency required.
 */
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const PORTS = [
  { port: 4000, label: "backend" },
  { port: 5173, label: "frontend" },
];

function canConnect(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(500);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

async function isPortInUse(port) {
  if (await canConnect(port, "127.0.0.1")) return true;
  if (await canConnect(port, "::1")) return true;
  return false;
}

const busy = [];
for (const { port, label } of PORTS) {
  if (await isPortInUse(port)) busy.push(`${port} (${label})`);
}

if (busy.length > 0) {
  console.error(`Cannot start: port(s) already in use: ${busy.join(", ")}.`);
  console.error(
    "Another dev server is probably running. Stop it first, or run only one side with " +
      "`npm run dev:backend` / `npm run dev:frontend`.",
  );
  process.exit(1);
}

const commands = [
  { label: "backend", args: ["--prefix", "backend", "run", "dev"] },
  { label: "frontend", args: ["--prefix", "frontend", "run", "dev"] },
];

const children = commands.map(({ label, args }) => {
  const child = spawn(npm, args, { cwd: root, stdio: "inherit", shell: true });
  child.on("error", (error) => {
    console.error(`[${label}] failed to start:`, error.message);
  });
  return child;
});

let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

for (const child of children) {
  child.on("exit", (code) => shutdown(code ?? 0));
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
