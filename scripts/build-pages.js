import { cp, copyFile, mkdir, rm } from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await copyFile(path.join(root, "index.html"), path.join(output, "index.html"));

for (const directory of ["css", "js", "imagens"]) {
  await cp(path.join(root, directory), path.join(output, directory), { recursive: true });
}

const vendorDirectory = path.join(output, "vendor");
await mkdir(vendorDirectory, { recursive: true });
await copyFile(
  path.join(root, "node_modules", "phaser", "dist", "phaser.min.js"),
  path.join(vendorDirectory, "phaser.min.js")
);
