function seeded() {
  let state = 1;
  window.__seed = (value) => (state = value >>> 0);
  Math.random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const withSeed = (browser) => ({
  async newPage(options) {
    const page = await browser.newPage(options);
    await page.addInitScript(seeded);
    return page;
  },
});

module.exports = { withSeed };
