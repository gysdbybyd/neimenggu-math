import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

const lan = process.argv.includes("--lan");
const host = lan ? "0.0.0.0" : "127.0.0.1";
const port = 8080;
const files = new Map([
  ["index.html", "text/html; charset=utf-8"],
  ["style.css", "text/css; charset=utf-8"],
  ["favicon.svg", "image/svg+xml"],
  ["content.js", "text/javascript; charset=utf-8"],
  ["questions.js", "text/javascript; charset=utf-8"],
  ["app.js", "text/javascript; charset=utf-8"],
]);

const server = createServer(async (request, response) => {
  const [pathname] = request.url.split("?", 1);
  const name = pathname === "/" ? "index.html" : pathname.slice(1);
  const mime = files.get(name);
  if (!mime || !["GET", "HEAD"].includes(request.method)) {
    response.writeHead(404).end("Not found");
    return;
  }
  try {
    const file = await readFile(new URL(name, import.meta.url));
    response.writeHead(200, {
      "Content-Type": mime,
      "Content-Length": file.length,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : file);
  } catch {
    response.writeHead(500).end("Could not read site file");
  }
});

server.on("error", error => {
  console.error(error.code === "EADDRINUSE" ? "端口 8080 已被占用，请先关闭占用该端口的程序。" : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`电脑访问  http://127.0.0.1:${port}/`);
  if (lan) {
    for (const addresses of Object.values(networkInterfaces())) {
      for (const { address, family, internal } of addresses ?? []) {
        if (family === "IPv4" && !internal) console.log(`同一 Wi-Fi 可试  http://${address}:${port}/`);
      }
    }
  }
  console.log("按 Ctrl+C 停止。");
});
