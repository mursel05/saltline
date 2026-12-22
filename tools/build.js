const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "dist", "Saltline.html");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const inlineFonts = (css) =>
  css.replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (match, rel) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, rel)).toString("base64")})`);
const isLocal = (ref) => !/^[a-z]+:\/\//i.test(ref);
const safe = (code) => code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");

let html = read("index.html").replace(/<link rel="(?:manifest|apple-touch-icon)" href="[^"]+">\n?/g, "");
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (tag, href) =>
  isLocal(href) ? `<style>\n${inlineFonts(read(href))}\n</style>` : tag,
);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (tag, src) =>
  isLocal(src) ? `<script>\n${safe(read(src))}\n</script>` : tag,
);

const unresolved = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter(isLocal);
if (unresolved.length) throw new Error("Unresolved local refs: " + unresolved.join(", "));

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Wrote ${path.relative(root, out)} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB)`);
