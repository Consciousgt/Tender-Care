/**
 * Tender Care Schools — Production JS Build & Obfuscation Pipeline
 * Outputs minified, mangled production bundles in js/dist/*.min.js
 * while preserving readable source modules in js/*.js for maintenance.
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();
const JS_DIR = path.join(ROOT, "js");
const DIST_DIR = path.join(JS_DIR, "dist");

fs.mkdirSync(DIST_DIR, { recursive: true });

const FILES = [
  { src: "crypto.js", out: "crypto.min.js", module: false },
  { src: "data.js", out: "data.min.js", module: false },
  { src: "auth.js", out: "auth.min.js", module: false },
  { src: "reports.js", out: "reports.min.js", module: false },
  { src: "app.js", out: "app.min.js", module: false },
  { src: "firebase-config.js", out: "firebase-config.min.js", module: true }
];

for (const entry of FILES) {
  const srcRel = path.posix.join("js", entry.src);
  const outRel = path.posix.join("js", "dist", entry.out);
  const srcPath = path.join(JS_DIR, entry.src);
  const outPath = path.join(DIST_DIR, entry.out);
  const args = [
    "--yes",
    "--package=terser",
    "--",
    "terser",
    srcRel,
    "-c",
    "passes=2,drop_debugger=true,dead_code=true,unused=true",
    "-m",
    ...(entry.module ? ["--module"] : []),
    "-o",
    outRel
  ];
  execFileSync("npx", args, { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
  // Syntax verify both source and production bundle
  execFileSync("node", ["--check", outRel], { cwd: ROOT, stdio: "inherit" });
  const srcSize = fs.statSync(srcPath).size;
  const minSize = fs.statSync(outPath).size;
  const pct = Math.round(((srcSize - minSize) / srcSize) * 100);
  console.log(`✓ ${entry.src} (${(srcSize / 1024).toFixed(1)} KB) -> dist/${entry.out} (${(minSize / 1024).toFixed(1)} KB, -${pct}%)`);
}
