const assert = require("assert");
const { openGame } = require("../harness");

const d3d = (vendor, name) => `ANGLE (${vendor}, ${name} (0x36334330) Direct3D11 vs_5_0 ps_5_0, D3D11)`;

const DEVICES = [
  { gpu: "Apple GPU", phone: true, want: "low" },
  { gpu: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", cores: 16, memory: 16, want: "low" },
  { gpu: d3d("Microsoft", "Microsoft Basic Render Driver"), cores: 8, memory: 8, want: "low" },
  { gpu: d3d("Intel", "Intel(R) HD Graphics 530"), cores: 8, memory: 16, want: "low" },
  { gpu: d3d("Intel", "Intel(R) UHD Graphics 620"), cores: 8, memory: 8, want: "low" },
  { gpu: d3d("Intel", "Intel(R) UHD Graphics"), cores: 4, memory: 8, want: "low" },
  { gpu: d3d("AMD", "AMD Radeon(TM) Graphics"), cores: 12, memory: 4, want: "low" },
  { gpu: "ANGLE (Intel, Intel(R) HD Graphics 400 Direct3D11 vs_5_0 ps_5_0), or similar", cores: 8, want: "low" },
  { gpu: "ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)", cores: 8, memory: 4, want: "low" },
  { gpu: d3d("Qualcomm", "Qualcomm(R) Adreno(TM) 690 GPU"), cores: 8, memory: 16, want: "low" },
  { gpu: d3d("Intel", "Intel(R) UHD Graphics"), cores: 12, memory: 16, want: "medium" },
  { gpu: d3d("Intel", "Intel(R) Iris(R) Xe Graphics"), cores: 16, memory: 16, want: "medium" },
  { gpu: "ANGLE (Intel, Intel(R) HD Graphics Direct3D11 vs_5_0 ps_5_0), or similar", cores: 12, want: "medium" },
  { gpu: d3d("AMD", "AMD Radeon(TM) Graphics"), cores: 12, memory: 16, want: "medium" },
  { gpu: d3d("AMD", "AMD Radeon(TM) RX Vega 10 Graphics"), cores: 8, memory: 8, want: "medium" },
  { gpu: d3d("NVIDIA", "NVIDIA GeForce MX150"), cores: 8, memory: 8, want: "medium" },
  { gpu: d3d("NVIDIA", "NVIDIA GeForce GT 710"), cores: 8, memory: 16, want: "medium" },
  { gpu: d3d("Qualcomm", "Qualcomm(R) Adreno(TM) X1-85 GPU"), cores: 12, memory: 16, want: "medium" },
  { gpu: "Brave", cores: 2, memory: 4, want: "medium" },
  { gpu: "", cores: 8, memory: 8, want: "medium" },
  { gpu: d3d("NVIDIA", "NVIDIA GeForce GTX 1650"), cores: 4, memory: 8, want: "high" },
  { gpu: "ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar", cores: 12, want: "high" },
  { gpu: d3d("NVIDIA", "NVIDIA GeForce RTX 4060 Laptop GPU"), cores: 16, memory: 16, want: "high" },
  { gpu: d3d("AMD", "AMD Radeon RX 6600"), cores: 12, memory: 16, want: "high" },
  { gpu: d3d("AMD", "AMD Radeon 780M Graphics"), cores: 16, memory: 16, want: "high" },
  { gpu: d3d("Intel", "Intel(R) Arc(TM) A750 Graphics"), cores: 12, memory: 16, want: "high" },
  { gpu: "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", cores: 8, memory: 8, want: "high" },
];

const checks = {
  async "until the player picks a preset, the game starts on one the device can run"(page) {
    const { started, got } = await page.evaluate((devices) => ({ started: __G.quality.name, got: devices.map((d) => SLGovernor.presetFor(d)) }), DEVICES);
    const wrong = DEVICES.flatMap((d, i) => (got[i] === d.want ? [] : `${d.gpu || "no name"}: ${got[i]}, not ${d.want}`));
    assert.equal(wrong.length, 0, wrong.join("; "));
    assert.equal(started, "low", `a browser without a graphics card starts on ${started}`);
    return `${DEVICES.length} graphics chips get a preset that suits them, and names a browser hides get Medium`;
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

  async "Low does not fill a 4K canvas"(page) {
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
    sizesAre("Low on a 4K screen", r.low4k, { canvas: [1920, 1080], scene: [1333, 750] });
    sizesAre("Low on a 1080p laptop", r.lowLaptop.canvas, [1920, 1080]);
    sizesAre("Low on a phone", r.lowPhone.canvas, [1830, 824]);
    sizesAre("Medium on a 4K screen", r.medium4k.canvas, [3840, 2160]);
    return "on Low a 4K screen gets a 1080p canvas; the scene, phones and Medium keep their resolution";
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
