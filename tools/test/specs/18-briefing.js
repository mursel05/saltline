const assert = require("assert");
const { openGame } = require("../harness");

const EXPECTED = {
  "first-light": ["A", "B", "C"],
  "dry-tanks": ["1", "1", "1", "2"],
  dockworker: ["1"],
  "kennel-master": ["1", "1", "1", "2"],
  "storm-surge": ["1", "1", "1"],
  "iron-gulls": ["1", "1", "1", "1", "2"],
  "saltline-zero": ["1", "2", "2"],
  "black-water": ["1", "2"],
  "quiet-boarding": ["1", "2", "3"],
  passenger: ["1"],
  "bad-cargo": ["1", "1", "2"],
  "dead-drift": ["1", "1", "1"],
  "sink-the-signal": ["1", "1", "1", "2", "3"],
  landfall: ["1", "2", "2", "2"],
  "three-short": ["1", "2"],
  "proving-ground": ["1", "1"],
  "assembly-line": ["1", "1", "2", "2"],
  "last-signal": ["1", "2"],
};

module.exports = {
  name: "briefing",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 1366, height: 768 } });
    await page.click('[data-sl="campaign"]');
    const ops = await page.evaluate(() =>
      SLOperations.OPS.map((op, i) => {
        document.querySelectorAll(".sl-opc")[i].click();
        const svg = document.querySelector(".sl-map svg");
        const box = svg.getBoundingClientRect();
        const panel = document.querySelector(".sl-op-detail").getBoundingClientRect();
        const pins = [...svg.querySelectorAll(".sl-map-pin")];
        return {
          id: op.id,
          area: op.area,
          names: [...svg.querySelectorAll(".sl-map-label")].map((t) => t.textContent),
          tasks: document.querySelector(".sl-d-tasks").textContent,
          overlap: pins.some((p, i) => {
            const a = p.getBoundingClientRect();
            return pins.slice(i + 1).some((q) => {
              const b = q.getBoundingClientRect();
              return Math.hypot(a.x - b.x, a.y - b.y) < a.width * 0.8;
            });
          }),
          walls: svg.querySelectorAll(".sl-map-yard rect").length,
          labels: pins.map((p) => p.textContent),
          outside: pins.filter((p) => {
            const r = p.getBoundingClientRect();
            return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom;
          }).length,
          fits: box.left >= panel.left && box.right <= panel.right && box.width > 150,
        };
      }),
    );
    assert.equal(ops.length, 18);
    assert.match(await page.evaluate(() => document.querySelector(".m-premise").textContent), /Eighteen operations/);
    for (const id of ["kennel-master", "bad-cargo"]) assert.match(ops.find((o) => o.id === id).tasks, /Hunt down the armored alpha/);
    assert.match(ops.find((o) => o.id === "black-water").tasks, /Hold the quay for 60s/, "the briefing and the HUD name one task differently");
    const EXIT = { yard: ["Boat", "Reach the boat"], ship: ["Ladder", "Reach the bow ladder"], island: ["Boat", "Reach the boat"] };
    const ISLAND = ["landfall", "three-short", "proving-ground", "assembly-line", "last-signal"];
    for (const op of ops) {
      assert.equal(op.area, ISLAND.includes(op.id) ? "island" : /quiet|passenger|cargo|drift|sink/.test(op.id) ? "ship" : "yard", `${op.id} plays in ${op.area}`);
      const [label, last] = EXIT[op.area];
      assert.ok(op.names.includes("Start") && op.names.includes(label), `${op.id}: map labels ${op.names}`);
      assert.ok(op.tasks.endsWith(last), `${op.id}: objectives "${op.tasks}"`);
      assert.ok(!op.overlap, `${op.id}: two pins cover each other`);
      assert.deepEqual(op.labels, EXPECTED[op.id], `${op.id}: pins ${op.labels}`);
      assert.equal(op.outside, 0, `${op.id}: a pin is off the map`);
      assert.ok(op.walls > (op.area === "ship" ? 12 : 20), `${op.id}: the map shows ${op.walls} walls`);
      assert.ok(op.fits, `${op.id}: the map does not fit the panel`);
    }

    const compass = await page.evaluate(() => {
      const wrong = [];
      const check = (text, z, where) => {
        const word = /\b(north|south)\b/i.exec(text || "");
        word && (word[1].toLowerCase() === "north") !== z < 0 && wrong.push(`${where}: "${text}" is at z ${z}`);
      };
      for (const r of [...__G.level.relaysAll.map((r) => ({ ...r, z: r.pos.z })), ...SLOperations.RELAYS]) check(r.label, r.z, r.id);
      for (const op of SLOperations.OPS) for (const t of op.tasks) t.where && check(t.where, t.pos[1], op.id);
      return wrong;
    });
    assert.deepEqual(compass, [], "directions in the text do not match the compass");

    const calls = await page.evaluate(() =>
      SLOperations.OPS.map((op) => {
        SLOperations.select(op.id);
        SLOperations.beforeReset(__G, "mission");
        return { id: op.id, relays: op.relays.length, all: Vu.all };
      }),
    );
    for (const { id, relays, all } of calls) assert.ok(relays || !/three dark/i.test(all), `${id} has no relays, but Control says "${all}"`);

    await page.setViewportSize({ width: 915, height: 412 });
    const phone = await page.evaluate(() => {
      const m = document.querySelector(".sl-map").getBoundingClientRect();
      const d = document.querySelector(".sl-op-detail").getBoundingClientRect();
      return { w: Math.round(m.width), shown: m.top >= d.top && m.bottom <= d.bottom + 1 };
    });
    assert.ok(phone.shown && phone.w >= 150, `map on a phone: ${JSON.stringify(phone)}`);
    await page.click('[data-sl="back"]');
    await page.click('[data-sl="holdout"]');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sl-map")).display), "none");
    assert.deepEqual(errors, []);
    await page.close();
    return ["every op shows a map with pins numbered like its objectives", "north and south in the text match the compass", `the map fits a phone without scrolling (${phone.w} px wide)`];
  },
};
