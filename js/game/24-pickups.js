var SLPickups = (() => {
  let n = null;
  let root = null;
  const items = [];
  const CHANCE = {
    gull: { ammo: 0.38, health: 0.12 },
    hound: { ammo: 0.55, health: 0.25 },
    stevedore: { ammo: 0.55, health: 0.25 },
  };
  let geo = null;
  const mats = {};

  function init(game) {
    n = game;
    const T = n.THREE;
    root = new T.Group();
    root.name = "pickups";
    n.scene.add(root);
    geo = { box: new T.BoxGeometry(0.36, 0.22, 0.24), cross: new T.BoxGeometry(0.34, 0.1, 0.1) };
    mats.ammo = new T.MeshStandardMaterial({ color: 0x3d4a2a, roughness: 0.6, metalness: 0.3 });
    mats.health = new T.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.5 });
    mats.ammoGlow = glow(0xffc040, 5);
    mats.healthGlow = glow(0xff3030, 6);
    n.events.on("enemy:killed", (e) => {
      if (!e || !e.pos || !n.game || n.game.state !== "playing") return;
      const t = e.type || (e.enemy && e.enemy.type);
      if (e.enemy && e.enemy.isBoss) {
        for (let i = 0; i < 6; i++) drop(i % 3 === 2 ? "health" : "ammo", e.pos, 2.4);
        return;
      }
      const c = CHANCE[t];
      if (!c || (e.enemy && (e.enemy.repaired || e.enemy.lure))) return;
      const r = Math.random();
      r < c.health ? drop("health", e.pos, 0.6) : r < c.health + c.ammo && drop("ammo", e.pos, 0.6);
    });
  }

  function glow(hex, k) {
    try {
      const m = n.mats.emissive(hex, k);
      if (m) return m.clone();
    } catch {}
    return new n.THREE.MeshBasicMaterial({ color: new n.THREE.Color(hex).multiplyScalar(k) });
  }

  function drop(kind, at, spread) {
    const T = n.THREE;
    const g = new T.Group();
    const body = new T.Mesh(geo.box, mats[kind]);
    body.castShadow = !0;
    g.add(body);
    const a = new T.Mesh(geo.cross, kind === "ammo" ? mats.ammoGlow : mats.healthGlow);
    a.position.y = 0.12;
    g.add(a);
    if (kind === "health") {
      const b = a.clone();
      b.rotation.y = Math.PI / 2;
      g.add(b);
    }
    const x = at.x + (Math.random() - 0.5) * spread * 2;
    const z = at.z + (Math.random() - 0.5) * spread * 2;
    let y = 0;
    try {
      y = n.physics.groundHeight(x, z, Math.max(at.y, 0) + 2);
    } catch {}
    g.position.set(x, y + 0.3, z);
    root.add(g);
    items.push({ kind, obj: g, y, life: 30, t: Math.random() * 6 });
  }

  function give(kind) {
    const p = n.player;
    const w = n.weapon;
    if (kind === "health") {
      if (p.health >= p.maxHealth - 0.5) return !1;
      p.heal(30);
      n.hud && n.hud.message && n.hud.message("+30 health", 1.2);
      return !0;
    }
    const s = w && w.slots && w.slots[0];
    const got = [];
    if (s && Number.isFinite(s.reserve)) {
      const cap = s.carry ? s.carry.max : Math.round((s.magSize || 30) * 8);
      const add = s.carry ? s.carry.box : Math.max(4, Math.round((s.magSize || 30) * 0.8));
      s.reserve < cap && ((s.reserve = Math.min(cap, s.reserve + add)), got.push(`+${add} ${s.name || "ammo"}`));
    }
    const nade = typeof SLThrow !== "undefined" && SLThrow.refill();
    nade && got.push(`+1 ${SLThrow.SPEC[nade].name.toLowerCase()}`);
    if (!got.length) return !1;
    n.hud && n.hud.message && n.hud.message(got.join("  "), 1.2);
    return !0;
  }

  function update(dt) {
    if (!n) return;
    const p = n.player;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.t += dt;
      it.life -= dt;
      it.obj.rotation.y += dt * 1.6;
      it.obj.position.y = it.y + 0.32 + Math.sin(it.t * 3) * 0.06;
      it.obj.visible = it.life > 4 || Math.sin(it.t * 14) > 0;
      let take = !1;
      if (p && p.alive && Math.hypot(p.pos.x - it.obj.position.x, p.pos.z - it.obj.position.z) < 1.3 && Math.abs(p.pos.y - it.y) < 1.6)
        take = give(it.kind);
      if (take) {
        try {
          n.audio && n.audio.play && n.audio.play("reload_magin", { gain: 0.8, pitch: it.kind === "health" ? 1.3 : 1 });
        } catch {}
      }
      if (take || it.life <= 0) {
        root.remove(it.obj);
        items.splice(i, 1);
      }
    }
  }

  function clear() {
    for (const it of items) root && root.remove(it.obj);
    items.length = 0;
  }

  return { init, update, clear, drop };
})();
