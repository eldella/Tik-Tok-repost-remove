"use strict";

// Builds the Chrome Web Store upload zip: tiktok-repost-remover-v<version>.zip
// at the project root, containing exactly the shipped runtime files — no
// tests/, docs/, node_modules/, scripts/, or repo metadata. This is the free
// line (no license/paywall code exists on this branch at all).
//
// Dependency-free: shells out to the Windows-builtin bsdtar
// (C:\Windows\System32\tar.exe, ships with Windows 10 1803+ / Windows 11),
// which supports the zip format via `-a` (format auto-detected from the
// `.zip` extension). Picked over PowerShell's Compress-Archive because it
// writes plain stored/deflated zip entries without the extra wrapper
// Compress-Archive sometimes adds, and because `tar -tf` gives a simple way
// to verify the resulting contents from the same tool that built it.
//
// On a non-Windows PATH (e.g. this script run under a POSIX shell whose own
// `tar` is picked up first) a plain `tar` is tried as a fallback; that tar
// must also support `-a`/zip for this script to produce a usable zip.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");

const SHIPPED_ENTRIES = [
  "manifest.json",
  "content.js",
  "popup.html",
  "popup.js",
  "icon16.png",
  "icon48.png",
  "icon128.png",
  "icon512.png",
  "_locales"
];

function resolveTar() {
  if (process.platform === "win32") {
    const systemRoot = process.env.SystemRoot || "C:\\Windows";
    const builtin = path.join(systemRoot, "System32", "tar.exe");
    if (fs.existsSync(builtin)) return builtin;
  }
  return "tar";
}

function main() {
  const manifestPath = path.join(ROOT, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const version = manifest.version;
  if (!version) throw new Error("manifest.json has no version field");

  const missing = SHIPPED_ENTRIES.filter((entry) => !fs.existsSync(path.join(ROOT, entry)));
  if (missing.length) {
    throw new Error(`Cannot pack: missing expected file(s): ${missing.join(", ")}`);
  }

  const zipName = `tiktok-repost-remover-v${version}.zip`;
  const zipPath = path.join(ROOT, zipName);
  if (fs.existsSync(zipPath)) fs.rmSync(zipPath);

  const tarBin = resolveTar();

  execFileSync(tarBin, ["-a", "-c", "-f", zipName, ...SHIPPED_ENTRIES], {
    cwd: ROOT,
    stdio: "inherit"
  });

  const listing = execFileSync(tarBin, ["-tf", zipName], { cwd: ROOT })
    .toString("utf8")
    .split(/\r?\n/)
    .filter(Boolean);

  console.log(`\nBuilt ${zipName} (${listing.length} entries):`);
  for (const entry of listing) console.log(`  ${entry}`);
}

main();
