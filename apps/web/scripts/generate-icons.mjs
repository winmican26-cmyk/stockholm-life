#!/usr/bin/env node
/**
 * Generates PWA and app icons from the original SVG sources in apps/web/assets.
 * Run from apps/web: pnpm generate:icons
 */
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = (name) => `${root}assets/${name}`;

const outputs = [
  { input: "icon.svg", output: "public/icons/icon-192.png", size: 192 },
  { input: "icon.svg", output: "public/icons/icon-512.png", size: 512 },
  { input: "icon-maskable.svg", output: "public/icons/icon-maskable-512.png", size: 512 },
  { input: "icon-maskable.svg", output: "src/app/apple-icon.png", size: 180 },
];

for (const item of outputs) {
  const svg = await readFile(source(item.input));
  const target = `${root}${item.output}`;
  await mkdir(target.slice(0, target.lastIndexOf("/")), { recursive: true });
  await sharp(svg).resize(item.size, item.size).png().toFile(target);
  console.log(`wrote ${item.output} (${item.size}x${item.size})`);
}

await mkdir(`${root}src/app`, { recursive: true });
await copyFile(source("icon.svg"), `${root}src/app/icon.svg`);
console.log("wrote src/app/icon.svg");
