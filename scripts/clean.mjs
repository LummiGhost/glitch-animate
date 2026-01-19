import { rm } from "node:fs/promises";

const targets = [new URL("../dist", import.meta.url)];

for (const url of targets) {
  await rm(url, { recursive: true, force: true });
}
