import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8000);
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp"
};

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Método não permitido.");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch (error) {
    response.writeHead(400);
    response.end("Endereço inválido.");
    return;
  }

  const localPathname = pathname === "/vendor/phaser.min.js"
    ? "/node_modules/phaser/dist/phaser.min.js"
    : pathname;
  const requestedPath = path.resolve(root, `.${localPathname === "/" ? "/index.html" : localPathname}`);
  if (requestedPath !== root && !requestedPath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403);
    response.end("Acesso negado.");
    return;
  }

  try {
    const contents = await readFile(requestedPath);
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(requestedPath).toLowerCase()] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store"
    });
    response.end(request.method === "HEAD" ? undefined : contents);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EISDIR") {
      response.writeHead(404);
      response.end("Arquivo não encontrado.");
      return;
    }

    console.error("Erro ao abrir arquivo do jogo:", error);
    response.writeHead(500);
    response.end("Não foi possível abrir o arquivo do jogo.");
  }
});

server.on("error", (error) => {
  console.error("Não foi possível iniciar o servidor local:", error);
  process.exitCode = 1;
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Jogo disponível em http://127.0.0.1:${port}/`);
  console.log("Feche esta janela para encerrar o servidor.");
});
