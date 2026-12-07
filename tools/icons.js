const path = require("path");
const { launch, root } = require("./test/harness");

const sizes = [
  ["icon-192.png", 192, 0.7],
  ["icon-512.png", 512, 0.7],
  ["icon-maskable-512.png", 512, 0.5],
  ["apple-touch-icon.png", 180, 0.66],
];

const markup = (size, scale) => `<!DOCTYPE html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;background:#ffb347;display:flex;align-items:center;justify-content:center">
<span style="font:900 ${Math.round(size * scale)}px/1 'Arial Black',Arial,sans-serif;color:#0b0d0f;transform:translateY(${Math.round(size * 0.02)}px)">S</span>
</div></body></html>`;

(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  for (const [file, size, scale] of sizes) {
    await page.setContent(markup(size, scale));
    await page.screenshot({ path: path.join(root, "icons", file), clip: { x: 0, y: 0, width: size, height: size } });
    console.log("Wrote icons/" + file);
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
