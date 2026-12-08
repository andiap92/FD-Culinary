import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const publicRoot = resolve(projectRoot, "public");
const sourceRoot = resolve(projectRoot, "src");
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";
const maxUrlLength = 2048;

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webm": "video/webm"
};

const securityHeaders = {
  "Cache-Control": "no-cache",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Origin-Agent-Cluster": "?1",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-Permitted-Cross-Domain-Policies": "none",
  "X-XSS-Protection": "0"
};

/** Return a static asset path only when its decoded path remains inside an allowed root. */
function resolveRequestPath(requestUrl = "/") {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl, "http://localhost").pathname);
  } catch {
    return null;
  }

  if (pathname.includes("\\") || pathname.includes("\0")) return null;
  if (pathname === "/") return join(publicRoot, "index.html");

  const isSourceFile = pathname.startsWith("/src/");
  const root = isSourceFile ? sourceRoot : publicRoot;
  const relativePath = isSourceFile ? pathname.slice(5) : pathname.slice(1);
  const filePath = resolve(root, relativePath);
  return filePath.startsWith(`${root}${sep}`) ? filePath : null;
}

function sendError(response, statusCode, message) {
  response.writeHead(statusCode, {
    ...securityHeaders,
    "Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8"
  });
  response.end(message);
}

async function handleRequest(request, response) {
  if (request.url.length > maxUrlLength) {
    sendError(response, 414, "URI too long");
    return;
  }
  
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    sendError(response, 405, "Method not allowed");
    return;
  }

  const filePath = resolveRequestPath(request.url);
  if (!filePath) {
    sendError(response, 400, "Bad request");
    return;
  }

  try {
    const content = await readFile(filePath);
    const contentType = mimeTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream";
    response.writeHead(200, {
      ...securityHeaders,
      "Content-Length": content.length,
      "Content-Type": contentType
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    const statusCode = error.code === "ENOENT" || error.code === "EISDIR" ? 404 : 500;
    sendError(response, statusCode, statusCode === 404 ? "Not found" : "Server error");
  }
}

const server = createServer({ maxHeaderSize: 8 * 1024 }, handleRequest);
server.headersTimeout = 10_000;
server.requestTimeout = 15_000;
server.keepAliveTimeout = 5_000;
server.maxRequestsPerSocket = 1000;
server.on("clientError", (_error, socket) => {
  if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
});
server.listen(port, host, () => console.log(`FD Culinary is listening on ${host}:${port}`));
