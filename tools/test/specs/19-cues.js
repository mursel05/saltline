const assert = require("assert");
const { openGame } = require("../harness");

module.exports = {
  name: "cues",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", noaudio: "" } });

    const synth = await page.evaluate(() => {
      const measure = (name) => {
        const b = K6(name, 0);
        const d = b.ch[0];
        let sum = 0;
        let peak = 0;
        let bad = 0;
        for (const v of d) {
          Number.isFinite(v) || bad++;
          sum += v * v;
          peak = Math.max(peak, Math.abs(v));
        }
        return { name, secs: +(d.length / b.sr).toFixed(2), rms: +Math.sqrt(sum / d.length).toFixed(3), peak: +peak.toFixed(2), seam: +Math.abs(d[0] - d[d.length - 1]).toFixed(3), bad };
      };
      const t = performance.now();
      const loop = measure("music_boss");
      const ms = Math.round(performance.now() - t);
      return { loop, ms, drums: measure("music_drums"), rest: Object.keys(Ir).filter((k) => /^(cue_|voice_)/.test(k)).map(measure) };
    });
    assert.equal(synth.loop.secs, 20, "the boss loop must be exactly eight bars");
    assert.ok(synth.loop.rms > 0.06 && synth.loop.rms < synth.drums.rms * 1.3, `boss loop level ${synth.loop.rms}, drums ${synth.drums.rms}`);
    assert.ok(synth.loop.seam < 0.1, `click at the loop point: ${synth.loop.seam}`);
    assert.equal(synth.rest.length, 12);
    for (const s of [synth.loop, ...synth.rest]) {
      assert.equal(s.bad, 0, `${s.name} has invalid samples`);
      assert.ok(s.rms > 0.01 && s.peak <= 1, `${s.name}: rms ${s.rms}, peak ${s.peak}`);
    }
    notes.push(`boss loop ${synth.loop.secs} s at ${synth.loop.rms} RMS (drums ${synth.drums.rms}), 2 cues, 10 voice clips`);

    await page.mouse.click(5, 5);
    await page.waitForFunction(() => __G.audio.music && K6 && __G.audio.ready, null, { timeout: 60000 });
    const music = await page.evaluate(async () => {
      await Promise.race([__G.audio.ready, new Promise((r) => setTimeout(r, 90000))]);
      SLCampaign.state.op = "kennel-master";
      T.start("kennel-master");
      T.god();
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const level = () => __G.audio.music.debug().layers.music_boss;
      const until = async (f) => {
        for (let i = 0; i < 60 && !f(); i++) await wait(250);
        return level();
      };
      const before = await until(() => level() !== null);
      const b = SLBosses.spawn("mastiff", [13, 7], { hp: 500 });
      const during = await until(() => level() > 0.5);
      b.applyDamage ? b.applyDamage(1e6, b.pos) : 0;
      return { before, during, flag: __G.audio.music.debug().boss };
    });
    assert.equal(music.before, 0, `boss layer plays before the boss: ${music.before}`);
    assert.ok(music.during > 0.5, `boss layer stayed at ${music.during}`);
    const after = await page.evaluate(async () => {
      for (const b of __G.enemies.list.filter((e) => e.isBoss)) b.alive = !1;
      __G.events.emit("boss:dead", {});
      return __G.audio.music.debug().boss;
    });
    assert.equal(after, false, "the boss layer keeps playing after the boss is dead");
    notes.push("boss music comes in with the boss and leaves with it");

    const barks = await page.evaluate(() => {
      const played = [];
      const play = __G.audio.play;
      __G.audio.play = (name, o) => (played.push(name), play.call(__G.audio, name, o));
      SLBosses.reset && SLBosses.reset();
      T.start("dockworker");
      T.god();
      T.holdAt(SLMissions.marker ? SLMissions.marker.pos : __G.enemies && SLMissions.markers().find((m) => m.id === "hostage").pos, 3.4);
      const freed = played.includes("voice_mara_relief");
      const at = SLMissions.markers().find((m) => m.id === "hostage").pos;
      const boom = () => __G.events.emit("explosion", { pos: at.clone().setX(at.x + 1.3), size: 0.5 });
      boom();
      boom();
      const hits = played.filter((p) => p === "voice_mara_hurt").length;
      const line = SLCues.heard.find((h) => h.kind === "hit" && h.line);
      SLCues.tick(2);
      boom();
      const later = played.filter((p) => /voice_mara_(hurt|help)/.test(p)).length;
      const ilya = [SLCues.reset(), SLCues.bark("Ilya", "lost", at), played[played.length - 1]];
      __G.events.emit("mission:next", { index: 1 });
      SLCues.tick(3);
      __G.events.emit("star:missed", { id: "time" });
      return { freed, hits, line: line && line.line, later, ilya: ilya.slice(1), cues: played.filter((p) => p.startsWith("cue_")) };
    });
    assert.ok(barks.freed, "no voice when the hostage is freed");
    assert.equal(barks.hits, 1, "two hits at once must not stack two voices");
    assert.ok(barks.line, "the first hit has no subtitle line");
    assert.ok(barks.later >= 2, "the hostage stays silent on later hits");
    assert.match(barks.ilya[0], /^Ilya: /);
    assert.equal(barks.ilya[1], "voice_ilya_wait");
    assert.deepEqual(barks.cues, ["cue_setback", "cue_task", "cue_setback"], "expected: Mara's star lost, next objective, missed star");
    notes.push("hostages call out when freed, hit and left behind; cues for the next objective and a missed star");
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
