import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = 3300 + Math.floor(Math.random() * 1000);
const origin = `http://127.0.0.1:${port}`;
const serverProcess = spawn(process.execPath, ["server.js"], {
  cwd: new URL("..", import.meta.url),
  env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) },
  stdio: "ignore"
});

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(origin);
      if (response.ok) return;
    } catch {
      await delay(100);
    }
  }
  throw new Error("Local server did not start in time");
}

try {
  await waitForServer();

  const checks = [
    ["root page", () => fetch(origin), 200],
    ["static JS", () => fetch(`${origin}/src/js/app.js`), 200],
    ["missing file", () => fetch(`${origin}/not-found`), 404],
    ["path traversal", () => fetch(`${origin}/%2e%2e%2fserver.js`), 400],
    ["write method", () => fetch(origin, { method: "POST" }), 405],
    ["oversized URL", () => fetch(`${origin}/${"a".repeat(2100)}`), 414]
  ];
  let failed = 0;
  for (const [name, request, expected] of checks) {
    const response = await request();
    const ok = response.status === expected;
    if (!ok) failed += 1;
    if (name === "root page" && response.headers.get("content-security-policy")?.includes("frame-ancestors 'none'") !== true) failed += 1;
    console.log(`${ok ? "PASS" : "FAIL"} ${name}: HTTP ${response.status}, expected ${expected}`);
    await response.arrayBuffer();
  }

  const concurrency = 40;
  const requestsPerWorker = 50;
  let successes = 0;
  let errors = 0;
  const durations = [];
  const start = performance.now();
  await Promise.all(Array.from({ length: concurrency }, async () => {
    for (let index = 0; index < requestsPerWorker; index += 1) {
      const requestStart = performance.now();
      try {
        const response = await fetch(origin);
        await response.arrayBuffer();
        durations.push(performance.now() - requestStart);
        if (response.status === 200) successes += 1;
        else errors += 1;
      } catch {
        errors += 1;
      }
    }
  }));
  const elapsedSeconds = (performance.now() - start) / 1000;
  durations.sort((a, b) => a - b);
  const percentile = (fraction) => durations[Math.min(durations.length - 1, Math.floor(durations.length * fraction))] ?? 0;
  console.log(`LOAD ${successes} successful / ${errors} failed; concurrency=${concurrency}; total=${(concurrency * requestsPerWorker)}; ${elapsedSeconds.toFixed(2)}s; ${(successes / elapsedSeconds).toFixed(1)} req/s; p95=${percentile(0.95).toFixed(1)}ms`);
  if (errors > 0) failed += 1;
  process.exitCode = failed === 0 ? 0 : 1;
} finally {
  serverProcess.kill();
}
