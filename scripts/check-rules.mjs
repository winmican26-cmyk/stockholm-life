#!/usr/bin/env node
/**
 * Architecture guard for apps/*.
 *
 * Domain time and randomness must come from injected Clock / RandomSource
 * implementations in packages/game-core, never from ambient globals in app code.
 * See docs/02-technical-foundation.md §4.
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const appsDir = join(root, "apps");
const banned = [
  { pattern: /\bDate\.now\s*\(/g, label: "Date.now()" },
  { pattern: /\bMath\.random\s*\(/g, label: "Math.random()" },
];
const ignoredDirectories = new Set(["node_modules", ".next", "dist", "coverage", "out"]);

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...(await walk(join(dir, entry.name))));
      }
    } else if (entry.isFile() && /\.(ts|tsx|mts|js|mjs)$/.test(entry.name)) {
      files.push(join(dir, entry.name));
    }
  }
  return files;
}

const violations = [];
for (const file of await walk(appsDir)) {
  const source = await readFile(file, "utf8");
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const rule of banned) {
      if (new RegExp(rule.pattern.source).test(line)) {
        violations.push({
          file: relative(root, file).split(sep).join("/"),
          line: index + 1,
          label: rule.label,
          text: line.trim(),
        });
      }
    }
  });
}

if (violations.length > 0) {
  console.error("Architecture rule violated: use injected Clock / RandomSource instead of:");
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} uses ${v.label} -> ${v.text}`);
  }
  process.exit(1);
}

console.log("check-rules: OK (no ambient Date.now/Math.random in apps/*)");
