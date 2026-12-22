const assert = require("assert");
const { openGame } = require("../harness");

module.exports = {
  name: "startup-shaders",
  async run(browser) {
    const { page, errors } = await openGame(browser);
    const r = await page.evaluate(async () => {
      const baked = () => __G.mats.stats().baked;
      const undrawable = [];
      const inspect = () =>
        __G.scene.traverse((o) => {
          if (o.isMesh && [o.material].flat().some((m) => !m || !m.isMaterial)) undrawable.push(`${SLAreas.current}: ${o.parent.name} uses ${JSON.stringify(o.material)}`);
        });
      const yard = baked();
      inspect();
      await SLAreas.ensure("ship");
      inspect();
      const used = new Set(baked().map((set) => p_[set].fn));
      const ahead = __G.mats.stats().compiledAhead;
      return {
        undrawable,
        yard: yard.length,
        ahead: ahead.length,
        late: [...used].filter((fn) => !ahead.includes(fn)),
        wasted: ahead.filter((fn) => !used.has(fn)),
        outputs: (o_.match(/\bout vec4 \w+;/g) || []).length,
      };
    });
    assert.deepEqual(r.undrawable, [], "meshes without a real material are never drawn");
    assert.ok(r.yard > 20, `only ${r.yard} texture sets baked`);
    assert.deepEqual(r.late, [], "texture shaders compiled one at a time during loading: remove `rare` from these sets");
    assert.deepEqual(r.wasted, [], "texture shaders compiled at startup but never used: mark these sets `rare`");
    assert.equal(r.outputs, 1, "a texture shader with several outputs is compiled twice on Direct3D");
    assert.deepEqual(errors, []);
    await page.close();
    return [`${r.ahead} texture shaders compiled together, all of them used`];
  },
};
