const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "site");
const copied = ["index.html", "manifest.webmanifest", "icons"];
const VENDOR = "js/vendor/three.js";

const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const minify = (code, loader) => esbuild.transformSync(code, { loader, minify: true, target: "es2022", legalComments: "none" }).code;

function publish(name, extension, content) {
  const hash = crypto.createHash("sha256").update(content).digest("hex").slice(0, 10);
  const rel = `assets/${name}.${hash}.${extension}`;
  fs.writeFileSync(path.join(out, rel), content);
  return rel;
}

function replaceTags(html, pattern, tag) {
  let written = false;
  const result = html.replace(pattern, () => {
    if (written) return "";
    written = true;
    return `${tag}\n`;
  });
  if (!written) throw new Error(`index.html has nothing matching ${pattern}`);
  return result;
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "assets"), { recursive: true });
for (const entry of copied) fs.cpSync(path.join(root, entry), path.join(out, entry), { recursive: true });

let html = read("index.html");
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const game = scripts.filter((src) => src !== VENDOR);
if (scripts[0] !== VENDOR || game.some((src) => !src.startsWith("js/game/"))) throw new Error("Unexpected scripts in index.html: " + scripts.join(", "));

const vendorFile = publish("three", "js", read(VENDOR));
const gameFile = publish("game", "js", minify(game.map(read).join("\n;\n"), "js"));
const fontFiles = [];
const styles = read("css/ui.css").replace(/url\(\.\.\/fonts\/([\w-]+)\.woff2\)/g, (match, name) => {
  const file = publish(name, "woff2", fs.readFileSync(path.join(root, "fonts", `${name}.woff2`)));
  fontFiles.push(file);
  return `url(${path.basename(file)})`;
});
if (!fontFiles.length || styles.includes("url(../")) throw new Error("css/ui.css links files that are not published");
fs.copyFileSync(path.join(root, "fonts", "LICENSE.txt"), path.join(out, "assets", "fonts-license.txt"));
const styleFile = publish("ui", "css", minify(styles, "css"));

html = replaceTags(html, /<script src="js\/[^"]+"><\/script>\n?/g, `<script src="${vendorFile}"></script>\n<script src="${gameFile}"></script>`);
html = replaceTags(html, /<link rel="stylesheet" href="css\/ui\.css">\n?/g, `<link rel="stylesheet" href="${styleFile}">`);
fs.writeFileSync(path.join(out, "index.html"), html);

const missing = [...html.matchAll(/(?:src|href)="((?!https?:|data:)[^"#?]+)"/g)]
  .map((m) => m[1])
  .filter((ref) => !fs.existsSync(path.join(out, ref)));
const manifest = JSON.parse(fs.readFileSync(path.join(out, "manifest.webmanifest"), "utf8"));
for (const icon of manifest.icons) if (!fs.existsSync(path.join(out, icon.src))) missing.push(icon.src);
if (missing.length) throw new Error("Missing site files: " + missing.join(", "));

const size = (rel) => `${rel} (${(fs.statSync(path.join(out, rel)).size / 1024).toFixed(0)} KB)`;
console.log(`Wrote site/: ${scripts.length} scripts joined into ${[vendorFile, gameFile].map(size).join(" and ")}, ${size(styleFile)}, ${fontFiles.length} fonts`);
