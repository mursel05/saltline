const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "site");
const include = ["index.html", "manifest.webmanifest", "icons", "css", "js"];

fs.rmSync(out, { recursive: true, force: true });
for (const entry of include) fs.cpSync(path.join(root, entry), path.join(out, entry), { recursive: true });

const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
const missing = [...html.matchAll(/(?:src|href)="((?!https?:|data:)[^"#?]+)"/g)]
  .map((m) => m[1])
  .filter((ref) => !fs.existsSync(path.join(out, ref)));
const manifest = JSON.parse(fs.readFileSync(path.join(out, "manifest.webmanifest"), "utf8"));
for (const icon of manifest.icons) if (!fs.existsSync(path.join(out, icon.src))) missing.push(icon.src);
if (missing.length) throw new Error("Missing site files: " + missing.join(", "));

const count = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(dir, e.name)) : 1), 0);
console.log(`Wrote site/ (${count(out)} files)`);
