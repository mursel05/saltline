const assert = require("assert");
const { openGame } = require("../harness");

module.exports = {
  name: "weld",
  async run(browser) {
    const { page, errors } = await openGame(browser);
    const r = await page.evaluate(() => {
      const T = __G.THREE;
      const corners = (g) => {
        const rows = [];
        const count = (g.index || g.attributes.position).count;
        for (let i = 0; i < count; i++) {
          const v = g.index ? g.index.getX(i) : i;
          rows.push(Object.keys(g.attributes).sort().map((k) => {
            const a = g.attributes[k];
            return Array.from(a.array.slice(v * a.itemSize, (v + 1) * a.itemSize), (x) => x + 0).join();
          }).join("|"));
        }
        return rows;
      };
      const identical = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
      const sample = (skinned) => {
        const g = new T.SphereGeometry(1, 24, 16).toNonIndexed();
        const n = g.attributes.position.count;
        g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
        if (skinned) {
          g.setAttribute("skinIndex", new T.BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : Math.floor(i / 4 / 300))), 4));
          g.setAttribute("skinWeight", new T.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
        }
        g.addGroup(0, 600, 0);
        g.addGroup(600, n - 600, 1);
        return g;
      };
      const check = (g) => {
        const before = corners(g);
        const w = SLWeld.weldGeometry(T, g);
        return { same: identical(before, corners(w)), from: g.attributes.position.count, to: w.attributes.position.count, groups: JSON.stringify(w.groups) === JSON.stringify(g.groups), types: Object.keys(g.attributes).every((k) => w.attributes[k].array.constructor === g.attributes[k].array.constructor) };
      };
      const unique = new T.BufferGeometry();
      unique.setAttribute("position", new T.BufferAttribute(new Float32Array(90).map((_, i) => i), 3));
      const untouched = SLWeld.weldGeometry(T, unique) === unique;
      const ratio = (root, pick) => {
        let verts = 0;
        let tris = 0;
        root.traverse((o) => {
          if (!pick(o)) return;
          const g = o.geometry;
          verts += g.attributes.position.count;
          tris += (g.index || g.attributes.position).count / 3;
        });
        return { verts, tris, perTri: +(verts / tris).toFixed(2) };
      };
      let level;
      __G.scene.traverse((o) => o.name === "level-merged" && (level = o));
      return { plain: check(sample(false)), skinned: check(sample(true)), untouched, level: ratio(level, (o) => o.isMesh), enemies: ratio(__G.scene, (o) => o.isSkinnedMesh) };
    });
    for (const k of ["plain", "skinned"]) {
      assert.ok(r[k].same && r[k].groups && r[k].types, `${k} geometry changed: ${JSON.stringify(r[k])}`);
      assert.ok(r[k].to < r[k].from * 0.35, `${k}: ${r[k].from} -> ${r[k].to} vertices`);
    }
    assert.ok(r.untouched, "geometry without duplicates must be returned as it is");
    assert.ok(r.level.perTri < 1.3, `level: ${r.level.perTri} vertices per triangle`);
    assert.ok(r.enemies.perTri < 1, `enemies: ${r.enemies.perTri} vertices per triangle`);
    assert.deepEqual(errors, []);
    await page.close();
    return [
      "merging duplicate vertices keeps every triangle corner, group and data type",
      `level ${r.level.verts} vertices (${r.level.perTri} per triangle), enemies ${r.enemies.verts} (${r.enemies.perTri})`,
    ];
  },
};
