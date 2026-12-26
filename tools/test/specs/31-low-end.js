const assert = require("assert");
const { openGame } = require("../harness");

const checks = {
  async "the game starts on Low until the player picks a preset"(page) {
    const r = await page.evaluate(() => {
      const key = "saltline.settings.v1";
      const before = localStorage.getItem(key);
      const load = (settings) => {
        settings ? localStorage.setItem(key, JSON.stringify(settings)) : localStorage.removeItem(key);
        const { quality, sens } = iL();
        return { quality, sens };
      };
      const pressed = [...document.querySelectorAll('.seg button[data-q][aria-pressed="true"]')].map((b) => b.dataset.q);
      const result = { started: __G.quality.name, pressed, fresh: load(null), automatic: load({ quality: "auto", sens: 1.5 }), picked: load({ quality: "high", sens: 1.5 }) };
      before ? localStorage.setItem(key, before) : localStorage.removeItem(key);
      return result;
    });
    assert.deepEqual([r.started, r.pressed, r.fresh.quality], ["low", ["low"], "low"], "a first visit does not start on Low");
    assert.deepEqual(r.automatic, { quality: "low", sens: 1.5 }, "settings from the time of automatic presets do not start on Low, or lose the rest");
    assert.deepEqual(r.picked, { quality: "high", sens: 1.5 }, "a preset the player picked is not kept");
    return "the game starts on Low, also with settings from the time of automatic presets; a picked preset stays";
  },

  async "drawing the gun does not reset the world's lights"(page) {
    const r = await page.evaluate(async () => {
      const G = __G;
      await T.start("first-light");
      T.god();
      T.finishIntro();
      const { BoxGeometry, Mesh, MeshStandardMaterial } = G.THREE;
      const seen = { world: { drawn: 0, checked: 0 }, gun: { drawn: 0, checked: 0 } };
      const boxes = [G.camera, G.viewCamera].map((camera, i) => {
        const count = [seen.world, seen.gun][i];
        const material = new MeshStandardMaterial();
        material.customProgramCacheKey = () => (count.checked++, "probe");
        const box = new Mesh(new BoxGeometry(0.01, 0.01, 0.01), material);
        box.layers.mask = camera.layers.mask;
        box.frustumCulled = false;
        box.onBeforeRender = () => count.drawn++;
        G.camera.add(box);
        return box;
      });
      for (let i = 0; i < 2; i++) G.render.frame(0);
      for (const count of Object.values(seen)) count.drawn = count.checked = 0;
      for (let i = 0; i < 4; i++) G.render.frame(0);
      G.camera.remove(...boxes);
      return seen;
    });
    for (const [where, { drawn, checked }] of Object.entries(r)) {
      assert.ok(drawn >= 4, `the ${where} box was drawn ${drawn} times in 4 frames`);
      assert.equal(checked, 0, `Three.js checked a ${where} material again ${checked} times in 4 frames`);
    }
    return "the world and the gun keep their own lights, so no material is checked again for them";
  },

  async "a frame works out where everything is once"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const box = new G.THREE.Object3D();
      G.scene.add(box);
      const update = G.scene.updateMatrixWorld;
      let updates = 0;
      G.scene.updateMatrixWorld = function (force) {
        updates++;
        return update.call(this, force);
      };
      const seen = [3, 7].map((x) => {
        box.position.x = x;
        G.render.frame(0);
        return box.matrixWorld.elements[12];
      });
      delete G.scene.updateMatrixWorld;
      G.scene.remove(box);
      return { updates, seen, auto: G.scene.matrixWorldAutoUpdate };
    });
    assert.deepEqual(r.seen, [3, 7], `a box moved to 3 and then 7 was drawn at ${r.seen}`);
    assert.equal(r.updates, 2, `positions were worked out ${r.updates} times in 2 frames`);
    assert.equal(r.auto, true, "drawing the scene outside a frame has to work out positions too");
    return "positions are worked out once per frame, however many passes draw it";
  },

  async "lights that do not reach a surface are not shaded"(page) {
    const shaded = await page.evaluate(() => {
      const { THREE, renderer } = __G;
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 5;
      const material = new THREE.MeshStandardMaterial();
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <lights_physical_pars_fragment>", "$&\n#undef RE_Direct\nint shaded = 0;\n#define RE_Direct( a, b, c, d, e, f, g ) shaded ++")
          .replace("#include <dithering_fragment>", "gl_FragColor = vec4( float( shaded ) / 5.0, 0.0, 0.0, 1.0 );");
      };
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
      for (const { intensity, x } of [{ intensity: 5, x: 0 }, { intensity: 0, x: 0 }, { intensity: 5, x: 40 }]) {
        const light = new THREE.PointLight(0xffffff, intensity, 3);
        light.position.set(x, 0, 1);
        scene.add(light);
      }
      const target = new THREE.WebGLRenderTarget(4, 4);
      const pixel = new Uint8Array(4);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 2, 2, 1, 1, pixel);
      renderer.setRenderTarget(null);
      return pixel[0] / 51;
    });
    assert.equal(shaded, 1, `${shaded} of 3 lights are shaded, but one is off and one is out of reach`);
    return "a surface is only shaded by the lights that reach it";
  },

  async "Low draws no more pixels than its scene has"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const view = G.renderer.domElement;
      const set = (o, key, value) => Object.defineProperty(o, key, { value, configurable: true });
      const sizes = (width, height, dpr, name) => {
        const quality = G.quality;
        set(view, "clientWidth", width);
        set(view, "clientHeight", height);
        set(window, "devicePixelRatio", dpr);
        G.quality = { ...quality, name };
        G.render.resize();
        G.quality = quality;
        return { canvas: [view.width, view.height], scene: G.render.resolution.toArray() };
      };
      return {
        low4k: sizes(1920, 1080, 2, "low"),
        lowLaptop: sizes(1280, 720, 1.5, "low"),
        lowPhone: sizes(915, 412, 2.625, "low"),
        medium4k: sizes(1920, 1080, 2, "medium"),
      };
    });
    const sizesAre = (name, got, want) => assert.deepEqual(got, want, `${name}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
    const both = (width, height) => ({ canvas: [width, height], scene: [width, height] });
    sizesAre("Low on a 4K screen", r.low4k, both(1333, 750));
    sizesAre("Low on a 1080p laptop", r.lowLaptop, both(1333, 750));
    sizesAre("Low on a phone", r.lowPhone, both(1281, 576));
    sizesAre("Medium on a 4K screen", r.medium4k.canvas, [3840, 2160]);
    return "on Low the canvas is as small as the scene on every screen; Medium still fills a 4K canvas";
  },
};

module.exports = {
  name: "low-end",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { q: "" } });
    const notes = [];
    const failed = [];
    for (const [what, check] of Object.entries(checks)) {
      try {
        notes.push(await check(page));
      } catch (e) {
        failed.push(`${what}: ${e.message.split("\n")[0]}`);
      }
    }
    assert.equal(failed.length, 0, failed.join("\n"));
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
