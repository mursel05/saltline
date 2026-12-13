# Saltline Roadmap

Single source of truth for what is done, what is broken, and what comes next. Update it at the end of every work session: move items, add findings, never delete history from **Done**.

Status legend: ✅ done and verified · 🟡 done, only partly verified · ❌ not started · ➖ built, then removed · 🐞 known bug

---

## 1. Snapshot (2026-12-13)

| Area | State |
|---|---|
| Codebase | 40 classic scripts in `js/game/`, single-file build via `node tools/build.js` |
| Campaign | 10 operations, 3 acts + finale, unlock by progress |
| Mission types | relays, fuel, hostage, demolition, boss, clear area, hunt, destroy docks, timed defuse, scope recon, Mule escort (hold zone still exists, no op uses it) |
| Bosses | Mastiff (Op 5), Albatross (Op 10) |
| Guns | 10 (PAC-9, VX-7, Breaker-12, LR-3, SR-6 with a 3× scope, TR-3, B-90, PAC-4, Skiff, Harbor .44) |
| Version control | ✅ git, private GitHub repo `mursel05/saltline` |
| Automated tests | ✅ `npm test`: 19 headless specs (ui, missions, bosses, failures, systems, regressions, mobile, accuracy, mission-types, melee-stats, throwables, variants, stealth, holdout-bosses, player-reports, briefing, cues, weld, scope) + `npm test -- dist` |
| Playtest data | ✅ Every run is logged on the device (Stats screen, Export); `node tools/analyze.js` makes a balance report |
| CI | ✅ GitHub Actions on every push / PR |
| Hosting | ✅ https://saltline.mursal.dev on Vercel, auto-deploy from `main`, Cloudflare CNAME (DNS only). A production build is promoted only after the CI `test` job passes (Vercel Deployment Check `Vercel - saltline: test`) |
| Human playtest | ✅ Mursal played the campaign on 2026-12-07 and re-tested the fixes step by step on 2026-12-08 (M3 done) |
| Mobile | ✅ M7 done: built, covered by specs, and checked by Mursal on a real phone (2026-12-08) |

---

## 2. Done

### Phase 1: Split and content
- ✅ Split the single HTML into `css/`, `js/game/00–24`, `js/vendor/three.js`; `tools/build.js` re-inlines to `dist/Saltline.html`
- ✅ 7 new guns with procedural 3D models (`18-gun-models.js`, `19-arsenal.js`); pellets, burst, falloff
- ✅ Operations on the same map with weather, enemy mix, par time, time limit (`20-operations.js`)
- ✅ Campaign progress in localStorage, ops and guns unlock by ops cleared (`21-campaign.js`)
- ✅ Debrief: next op, replay, unlock line; Quit to title on pause/dead/complete

### Phase 2: Missions, bosses, controls, menu
- ✅ Task runner `22-missions.js`: relays, fuel (carry slows you, sidearm only), hostage escort, hold zone, demolition with fuse, boss
- ✅ Dry Tanks ends by clearing the pier (was a 30 s boat defence until the M3 redesign)
- ✅ Hostage fails the op when killed (enemy LOS damage + explosions, also during background escort)
- ✅ Mastiff: armored front, rear weak point, cannon, mortar rings, charge into wall → stun, stomp, hound summons, enrage
- ✅ Albatross: shield, homing rockets, bolt sweeps, vent window, gull summons
- 🟡 Boss balance: mechanics verified, difficulty not playtested
- ✅ Pickups: ammo/health drops from kills, 6 from a boss (`24-pickups.js`)
- ✅ Lean Q/E (keyboard), D-pad left/right (pad): camera offset + roll, wall-clamped, enemies aim at lean position
- 🟡 Pad lean: wired, not tested on a real controller
- ✅ Keys remapped: F interact, X/Tab swap, V melee
- ✅ Home screen: Campaign / Holdout / Settings / Controls; operation select with objectives, threats, conditions, best time, loadout, difficulty
- ✅ Fixed root cause of dead home buttons (invisible `.loc-card` captured clicks)
- ✅ HUD: top bars (boss, hostage, uplink), colored markers per task type, op name in tally
- ✅ README documents files, task specs, controls

### Phase 3: Mobile (M7)
- ✅ Touch lean is hold-to-peek (was a toggle)
- ✅ Touch layout editor `25-mobile.js`: drag, size, opacity per button, presets Default / Left-handed / Claw, saved per orientation
- ✅ Fullscreen on Deploy + landscape lock on touch devices, rotate-to-landscape pause overlay
- ✅ Installable app: `manifest.webmanifest`, icons, iOS home-screen meta
- ✅ Short landscape screens: SWAP and JUMP no longer overlap the ammo HUD
- ✅ From Mursal's phone test: movable/minimizable editor panel, hold-or-tap setting for aim/peek/crouch, CROUCH button

### Phase 4: First campaign playtest fixes (M3.2)
- ✅ Gun accuracy while holding fire (🐞12): recoil no longer stacks between auto shots, pistol recoil falls off after 5 quick shots, moving hip spread cut on PAC-9, VX-7, TR-3, B-90, Skiff. `tools/accuracy.js` measures it, `09-accuracy.js` guards it
- ✅ Custom boss models (🐞13): `26-boss-models.js`. Mastiff is a four-legged armored walker (twin-barrel turret, mortar pod, caged rear reactor as the weak point); Albatross is a ducted-fan gunship (swept wings, rocket pods, belly core behind vent doors that open when the shield drops). Hit zones follow the new shapes
- ✅ Mission variety (🐞14): six new task types in `27-mission-types.js`; relays now only in Op 1 and no op uses a hold zone. `10-mission-types.js` checks each mechanic

| Op | Before | Now |
|---|---|---|
| 1 First Light | relays | relays (unchanged, tutorial) |
| 2 Dry Tanks | fuel → hold the boat | fuel → clear the pier |
| 3 Dockworker | hostage | hostage (unchanged) |
| 4 Last Light | 4 relays | hunt 3 armored alphas (position pings) |
| 5 Kennel Master | 2 relays → Mastiff | destroy 3 kennel docks that print Hounds → Mastiff |
| 6 Storm Surge | 2 relays → hold uplink | defuse 3 bombs with separate timers |
| 7 Blackout | demolition, 7 min | unchanged |
| 8 Iron Gulls | 3 relays → hold uplink | paint 4 roost masts through the scope → strike → clear the flock |
| 9 Black Water | hostage + fuel | unchanged |
| 10 Saltline Zero | 3 relays → Albatross | escort the Mule (EMP cargo bot) to the grid core → Albatross |

- ✅ HUD: objectives with live counters (timers, %) no longer restart the typewriter every second (🐞15)
- ✅ Death screen shows objective progress (was "Relays cut 0/0" in ops without relays)

### Phase 5: Balance, melee, run log (M3.2, second round)
- ✅ Run log (`28-stats.js`): every deploy saves op, difficulty, device, loadout, result and what ended it, task times, kills by type and by weapon, damage taken by source, per-gun shots / hit % / weak-point hits / trigger pulls and seconds to kill. Stats screen on the home menu; Export shares or downloads the JSON, Copy puts it on the clipboard. `tools/analyze.js` turns an export into a balance report
- ✅ Gun balance (🐞17): B-90 nerfed, Breaker-12 / LR-3 / Harbor .44 / Skiff buffed (table in §6). Guns can now have their own weak-point multiplier (`def.weak`)
- ✅ Melee (🐞16): V / middle mouse / RB / MELEE touch button. Rifle-butt strike, takedown on an unaware Hound from behind
- ✅ Floating hazard sign in the warehouse doorway moved onto the wall (🐞18)

### Phase 6: Depth (M4)
- ✅ Throwables (4.1, `29-throwables.js`): frag and smoke grenades on every input, cooking, bounces, smoke that blocks enemy sight, refills from ammo pickups, kills logged as `frag` in the run log and the Stats screen. Pad crouch moved to B only and swap to Y / D-pad up, to free LB and D-pad down
- ✅ Controls buttons removed from the home, pause and campaign screens; the Controls tab in Settings is the one place for them (🐞20)
- ✅ Move stick editable in the touch layout editor: Floating or Fixed, drag its position, size and opacity (layout saved per orientation like the buttons) (🐞21)
- ✅ Gulls no longer fly through the crane's hanging container off the right side of the yard: the container, the crane beams and the boom have colliders now (🐞22)
- ✅ New enemies (4.2, `30-variants.js`): Shield Hound, sniper drone, mine-layer. Each is in 3–4 ops and Holdout (waves 3 / 4 / 5), listed under Threats on the op card and named in the kill feed
- ✅ First balance pass from the 2026-12-09 log: Shield Hound plate breaks (🐞23), Hard Gull bolt 10 → 8 (🐞24)
- ✅ Gulls stay inside the yard fence (🐞25)
- ✅ Browser shortcuts blocked while playing; leaving mid-run asks first (🐞26)
- ✅ Performance overlay in Settings (`31-perf.js`): FPS, frame time, main-thread load, JS memory, draw calls, render resolution
- ✅ Skiff MP reads as one pistol; B-90 loose cartridge hidden (🐞27)
- ✅ Boss and objective bars hidden on the death and pause screens (🐞28)
- ✅ Home page centered and scaled on big screens (🐞29); calmer phone HUD in boss fights (🐞30)

### Phase 7: Stealth, Holdout bosses, player reports (M4 finished)
- ✅ Stealth opener (4.3, `32-stealth.js`): patrols start unaware. Loud shots (45 m), explosions, a sighting that gets reported, or a body found raise the alarm and bring a response wave. Crouching, darkness and smoke help; ops that open with a fight skip it
- ➖ Stars (4.4), upgrades (4.5) and equipment (4.6) were built and live for a few hours, then removed: Mursal had asked only for 4.3 and 4.7. The code is in commit `7a4788d` (`33-stars.js`, `34-upgrades.js`, `35-equipment.js`). Saves made in between keep their progress; the extra fields are ignored
- ✅ Holdout bosses (4.7): waves 5, 10, 15… (1300 + 110 × wave HP), Mastiff and Albatross in turn
- ✅ The eight bugs Mursal reported after playing on the phone (🐞32–🐞39)
- ✅ Frame-rate governor (`38-governor.js`): aims at the screen's refresh rate, lowers resolution before it drops a preset, settles for a steady 60 when 90 is out of reach
- ✅ Run log records average FPS, share of slow frames, refresh rate, preset and resolution per run; `tools/analyze.js` has a Frame rate table

### Phase 8: Content and polish (M5, in progress)
- ✅ Briefing map on the op card (`39-briefing.js`): yard outline, start and boat, pins numbered like the objectives; fits a phone without scrolling
- ✅ Boss music layer, a cue for the next objective, hostage voices with subtitles (`40-cues.js`): freed, hit, low health, spotted, left behind, near the boat
- ✅ Low-end GPU pass, first round (`41-weld.js`): duplicate vertices are merged, see §6
- ✅ SR-6 Fathom (Mursal's request): a rifle with a real 3× scope. Measured 3.00× against 1.54× for the LR-3's aim. Own scope picture, aim speed scaled to the zoom, 210 damage, 5 rounds, unlocks after 4 ops (`42-scope.js`, `21-scope.js`)

---

## 3. Known issues

| # | Issue | Status |
|---|---|---|
| 🐞1 | Boss explosions damaged the boss itself via `combat.explode` | ✅ Fixed: boss blasts skip bosses. Summons still take damage, so baiting mortars onto hounds is a tactic |
| 🐞2 | Mastiff took damage during its intro | ✅ Fixed: intro ignores damage |
| 🐞3 | Hostage walked through containers when the player climbed them | ✅ Fixed: trail ignores points more than 1.1 m above the floor; the hostage waits and says it can't climb |
| 🐞4 | Touch controls had no lean | ✅ Fixed: ◂ ▸ toggle buttons above the move stick |
| 🐞5 | Controller legend out of date | ✅ Fixed |
| 🐞6 | Dead CSS from the old cycler title | ✅ Removed |
| 🐞7 | Albatross bolt damage unverified | ✅ Verified: about 1 in 8 bolts hit for 10.5 on Hard; the earlier 0 was a test artifact |
| 🐞8 | Time-limit death always said "Uplink window closed" | ✅ Fixed: per-op `failText` (Blackout: "The grid rebooted"), default "Time ran out" |
| 🐞9 | (Mursal, phone) Touch layout editor: a button under the panel could not be moved | ✅ Fixed: panel drags by its title and minimizes (–/+); test covers a button starting under the panel |
| 🐞10 | (Mursal, phone) Aim and peek buttons had a fixed behaviour | ✅ Fixed: Settings › Touch aim / Touch peek / Touch crouch: Hold or Tap to toggle (defaults: tap, hold, tap), saved |
| 🐞11 | (Mursal, phone) No crouch on mobile | ✅ Fixed: CROUCH touch button, movable in the layout editor |
| 🐞12 | (Mursal, campaign) Automatic guns inaccurate when holding fire, worse while moving | ✅ Fixed: root cause was recoil climb stacking (hold time longer than the shot interval, camera climbed 5–8° per magazine). Now 1.2–1.6°. Hip-fire hits on a body-size target at 20 m went from 15–28% to 67–98% standing, 17–27% to 48–90% walking |
| 🐞13 | (Mursal, campaign) Bosses looked like scaled-up regular enemies | ✅ Fixed: new Mastiff and Albatross models (Phase 4) |
| 🐞14 | (Mursal, campaign) Too many ops felt the same (cut relays, hold area) | ✅ Fixed: campaign redesign with six new task types (Phase 4) |
| 🐞15 | (found while working) Objective text with a live timer re-typed itself every second | ✅ Fixed in `14-hud.js` |
| 🐞16 | (Mursal) No way to melee; the Controls screen listed V / RB but nothing used them | ✅ Fixed: melee implemented on all inputs, MELEE touch button, legends updated |
| 🐞17 | (Mursal) B-90 too strong; several guns felt the same and weak (no one-shots, small mags) | ✅ Tuned (§6). Needs a playtest with the run log on |
| 🐞18 | (Mursal, screenshot) Electric hazard sign floating in the warehouse doorway | ✅ Fixed: it was placed inside the door opening, 26 cm off the wall; now flush on the cladding left of the door |
| 🐞19 | (found by CI) Destroying the Mule could soft-lock the game: the player died but the death screen never came | ✅ Fixed: the Mule's own blast re-entered its explosion handler about 840 times until the stack overflowed inside the death handler. A destroyed Mule now ignores further damage. The flaky `mission-types` CI failure was this bug |
| 🐞20 | (Mursal) Controls button shown next to Settings everywhere, though Settings already has a Controls tab | ✅ Fixed: the separate buttons are gone |
| 🐞21 | (Mursal, phone) Move stick could not be placed or resized | ✅ Fixed: stick is in the layout editor (Floating / Fixed, position, size, opacity); `08-mobile.js` covers a fixed stick |
| 🐞22 | (Mursal) Gulls flew through the containers outside the map on the right | ✅ Fixed: root cause was the crane's hanging container (and its beams and boom) having no physics boxes, and Gulls avoid only physics boxes |
| 🐞23 | (Mursal, log) Shield Hounds could not be killed with ammo | ✅ Fixed: the plate sits on the turret, which always faces the player, so it blocked nearly every shot. The plate now has HP (60% of the Hound's, 102 on Hard) and breaks off, heating up as it takes damage |
| 🐞24 | (Mursal, log) Drones hit too hard: Gulls were 51% of all damage taken, 19 of 29 Saltline Zero runs ended "Killed by gull", 1 win in 29 | ✅ Tuned: Hard Gull bolt 10 → 8 (Saltline Zero 10.5 → 8.4); the sniper shot follows (42 → 37). Needs a new log |
| 🐞25 | (Mursal) Gulls flew outside the fence, behind the backdrop ships and containers, and shot from where they could not be seen or hit | ✅ Fixed: Gull steering targets and positions are clamped to the fenced yard (x −36.5…28.5, z −28.5…26.5, 1 m tolerance). `07-regressions.js` runs patrolling and fighting Gulls at the edges and one spawned past the quay |
| 🐞26 | (Mursal) Browser shortcuts fired while playing | ✅ Fixed: during play, Ctrl / Alt / Cmd combos, F-keys (not F11) and Backspace are blocked; in fullscreen the Keyboard Lock API also captures Ctrl+W / Ctrl+T etc. (Chrome, Edge); leaving or reloading mid-run asks first. Outside fullscreen the browser does not let a page block Ctrl+W, so the leave prompt is the safety net |
| 🐞27 | (Mursal, screenshots) Guns not held right; the Skiff MP looked like two guns | ✅ Fixed: the Skiff is the PAC-4 with add-ons, and they did not match. Its frame was tan under a black slide, and a barrel shroud with an orange ring hung below the frame like a second muzzle. Now the frame matches the slide, the shroud is gone and a short barrel tip sits on the real bore. Also: the B-90 showed the PAC-9's loose cartridge beside its drum, now hidden |
| 🐞28 | (Mursal, screenshot) Albatross health bar drawn over the death screen | ✅ Fixed: objective and boss bars live in a top container outside the HUD layer that fades on death; it now hides whenever the game is not playing. `04-failures.js` checks it on the death screen |
| 🐞29 | (Mursal) Home page at 1080p: text squeezed into the bottom-left corner | ✅ Fixed: on screens 1280×700 and up the title column is centered and its type and buttons scale with the screen; phones keep the left layout |
| 🐞30 | (Mursal, phone) Boss fight has too many words on screen | ✅ Fixed: on touch, radio subtitles are hidden while a boss bar is up, the HUD drops the "Objective" / "Vitals" labels, the op name, the compass degree numbers and the second-weapon line; the boss bar reads "SHIELD UP" / "SHOOT NOW" |
| 🐞31 | (found while working) Guns could be drawn by the world camera, so parts floated off the hands or sank into walls | ✅ Fixed: every gun mesh sits on the viewmodel layer (`VIEW_LAYER` in `19-arsenal.js`). `07-regressions.js` checks all 9 guns |
| 🐞32 | (Mursal, phone) Full screen and landscape should come on by themselves | ✅ Fixed as far as browsers allow: they need a tap first, so the first tap anywhere opens full screen and locks landscape. The installed app starts that way. Leaving full screen in a menu is respected until the next Deploy |
| 🐞33 | (Mursal) Holdout started with no way to choose guns | ✅ Fixed: Holdout opens a loadout screen (guns, difficulty, rules). The guns come first, so they show without scrolling on phones |
| 🐞34 | (Mursal) Hostage health never came back | ✅ Fixed: regenerates with the player's delay and rate (Hard: 16/s after 5.5 s without damage) |
| 🐞35 | (Mursal) Hostage faces did not look like faces | ✅ Fixed: new head and body in `37-people.js` (Mara and Ilya), same animations |
| 🐞36 | (Mursal) Auto reload sometimes did not happen | ✅ Fixed: root cause was a one-shot timer set by the last bullet, lost when a swap, melee or grenade interrupted it. The reload now follows the state of the gun and keeps trying |
| 🐞37 | (Mursal) Tapping fire during a reload should cancel it | ✅ Fixed: a new trigger press with rounds left cancels the reload and shoots. A held trigger or an empty gun does not cancel |
| 🐞38 | (Mursal, phone) Install prompt stopped showing | ✅ Fixed: an **Install app** button on the title and in Settings (`36-install.js`). Opens the browser's prompt when there is one, otherwise shows the steps; hidden once installed |
| 🐞39 | (Mursal, phone) Ultra ran at about 45 FPS and did not look better | 🟡 Fixed in code, needs a check on the phone. Root causes: the governor accepted anything above 46 FPS on every screen; Ultra drew the scene three times per frame; Ultra loaded the same 1024 textures as High and rendered the same pixels on phones. See §6 |
| 🐞40 | (found while working) GEAR covered the ammo readout on phones; at 780×360 the Install button pushed the title off the screen; on portrait phones the Holdout button ran off the edge | ✅ Fixed before release. `17-player-reports.js` checks the sizes. GEAR was later removed with the equipment |
| 🐞41 | (found while working) Relay labels, radio lines and hostage locations said north for south and the other way round | ✅ Fixed in the op text; `18-briefing.js` checks the words against the compass |
| 🐞42 | (found by the suite) Refreshing twice within about a second of the game loading reset the saved graphics preset, because the crash marker was cleared too late | ✅ Fixed: the marker clears as soon as the game is ready (`99-boot.js`) |
| 🐞43 | (Mursal, phone, screenshot) The installed app does not use the full height | ✅ Fixed: the app did fill the screen (1404×648 is 60% of 2340×1080), but the title and menu screens drew film-style black bars, 5.5% of the height each. They are gone on phones and on any window up to 600 px high, and the menus use the space. `08-mobile.js` checks it |

Open issues: 🐞39 is still open. Mursal's screenshot of 2026-12-13 (title screen, live version `7a4788d`, before the lighter M5 geometry) shows 45 FPS of 60 Hz on Ultra at 60% resolution, 372 calls, 1,928k triangles. Check again on the next version.

---

## 4. Next steps

Work top to bottom. A milestone is finished only when every item's **Done when** is met and this file is updated.

### M1: Safety net ✅
| Step | Done when |
|---|---|
| ✅ 1.1 `git init`, `.gitignore` (`node_modules`, `dist/`), first commit, private GitHub repo `saltline` | Repo on GitHub, history starts here |
| ✅ 1.2 Move headless test scripts into `tools/test/` with a `package.json` (`playwright-core`) and one command `npm test` | `npm test` runs all ops + boss + UI checks and exits non-zero on failure |
| ✅ 1.3 GitHub Actions: run `npm test` and the build on every push | Green check on `main` |
| ✅ 1.4 Vercel waits for CI: the `test` job reports `Vercel - saltline: test` through `vercel/repository-dispatch/actions/status`, set as a required Deployment Check | A red CI run leaves the previous version live |

### M2: Stabilize ✅
Every fix is covered by `tools/test/specs/07-regressions.js`. The hostage test was confirmed to fail on the old code.

| Step | Done when |
|---|---|
| ✅ 2.1 Fix 🐞1: `explode` skips the source boss and its summons when `src === "boss"` | Test: Mastiff HP unchanged after its own mortar volley |
| ✅ 2.2 Fix 🐞2: no damage in intro | Test: damage during intro is ignored |
| ✅ 2.3 Fix 🐞3: hostage samples ground height and refuses trail points the player reached by climbing; waits instead | Hostage never ends up on or inside a container in test |
| ✅ 2.4 Fix 🐞4: touch lean buttons | Mobile viewport screenshot shows them; tap sets `lean` |
| ✅ 2.5 Fix 🐞5, 🐞6, 🐞8, verify 🐞7 | Legend correct, dead CSS removed, op-specific fail text, bolt damage measured |

### M3: Playtest and balance ✅
| Step | Done when |
|---|---|
| ✅ 3.1 Mursal plays Ops 1–10 and notes: too easy / too hard / boring / confusing per op | Notes added under §6 (first run 2026-12-07) |
| ✅ 3.2 Tune from notes: boss HP, damage, wave sizes, hostage damage, fuel carry speed | Each change listed in §6 with reason. Two rounds done (Phases 4–5). Later tuning comes from exported run logs (`tools/analyze.js`) |
| ✅ 3.3 Pad + phone test | Mursal confirmed on 2026-12-08 |

### M4: Depth (more strategy and action) ✅
Order chosen for impact per effort: give the player new tools first, then enemies that ask for them, then reasons to replay.

| Step | Done when |
|---|---|
| ✅ 4.1 Throwables: frag (cooks, bounces, 3 s fuse, damage falls off with distance) and smoke (blocks enemy sight for 12 s). 2 of each per op, refilled at ammo pickups. G to throw a frag, H for smoke, LB / D-pad down on a pad, GRENADE + SMOKE touch buttons in the layout editor | Spec: a frag kills a Gull group and damages a Hound through the fall-off; smoke stops a Hound's sight line; counts refill at a pickup; run log counts kills by `frag` |
| ✅ 4.2 New enemies: shield Hound (front-immune, weak back), sniper drone (laser telegraph, then a heavy shot), mine-layer (drops proximity mines on its route) | Each appears in at least two ops and Holdout; spec per enemy covers its rule (`13-variants.js`) |
| ✅ 4.3 Stealth opener: patrols start unaware, an alarm wakes the yard (shots without a silencer, a body found, a drone sighting) | Op can be started quietly; takedowns and melee matter; spec covers alarm triggers |
| ➖ 4.4 Optional objectives per op → stars (no hostage damage, under par time, no alarm) | Built, then removed on 2026-12-13 |
| ➖ 4.5 Upgrades bought with stars between ops (armor, faster interact, bigger mags, an extra grenade) | Built, then removed on 2026-12-13 |
| ➖ 4.6 Equipment slot: auto-turret or cover barrier, chosen in the loadout | Built, then removed on 2026-12-13 |
| ✅ 4.7 Holdout boss every 5 waves | Waves 5, 10, 15 spawn a boss; spec |

### M5: Content and polish
| Idea | Why |
|---|---|
| Second map area (ship deck or warehouse interior) | Variety; ops no longer all on one yard |
| ✅ Boss music layer, hostage voice barks, objective stingers | Feedback and atmosphere |
| ✅ Mission intro briefing card with map pins | Clearer goals before deploy |
| 🟡 Performance pass on low-end GPUs | Stable frame rate in boss fights. First round done (§6); the next step needs frame-rate logs from a phone |

---

### M6: Multiplayer (co-op first, then versus)

**Goal:** play the campaign and Holdout with 2–4 friends; later private versus matches.

**Recommended architecture**
| Decision | Choice | Why |
|---|---|---|
| Authority | Host-authoritative listen server: the host's browser runs enemies, bosses, missions, pickups | The whole sim already runs client-side; no need to port physics/AI to Node |
| Transport v1 | WebSocket relay server (Node + `ws`, rooms, room codes) in `server/`, Docker, deployed on Northflank or Hetzner | Works behind any NAT, same stack as FastChat, easy to debug |
| Transport v2 | WebRTC DataChannels (unreliable channel for snapshots), relay server becomes signaling only, TURN fallback | Lower latency for versus; added only after co-op works |
| Sync model | Clients send own pose/aim/fire events at 30 Hz; host sends enemy/objective snapshots at 15–20 Hz; clients interpolate ~100 ms behind | Standard for small co-op shooters |
| Hits | Co-op: client-side hit detection, host applies damage (friends, trust is fine). Versus: host validates with lag compensation (rewind) | Responsive co-op now, fair versus later |
| Lobby | Room code + invite link `?room=XXXXXX`, no accounts in v1 | Fastest path to playing with friends |

**Biggest risk:** the code assumes one player (`n.player` is used by enemies, combat, missions, bosses, HUD). Step MP1 must land before any networking.

| Step | Done when |
|---|---|
| MP0 Spike: two tabs move a cube in sync through a local relay | Sync and interpolation proven, latency measured |
| MP1 Refactor to a `players` registry (local + remote); enemies/bosses pick targets from it; missions use nearest player; hostage follows nearest | All single-player specs still pass; a local test "ghost" player gets targeted |
| MP2 Relay server `server/`: rooms, codes, heartbeat, rate limit, max 4, Dockerfile, deploy | Two machines join the same room over the internet |
| MP3 Third-person teammate model + animations (run, crouch, lean, aim, fire, downed) | Teammate visible and readable at 30 m |
| MP4 Co-op sync: poses, shots/tracers, damage, enemy + boss snapshots, objectives, pickups, carry, hostage | Full co-op op completes on 2 machines |
| MP5 Co-op mechanics: downed + revive, enemy count/HP scale with players, shared objectives (one carries fuel, one covers), per-player debrief | Op 1–10 completable with 2 players |
| MP6 Lobby UI: Create / Join by code, invite link, ready-up, host picks op + difficulty, disconnect handling | Friend joins from a link in under 30 s |
| MP7 Versus: Team Deathmatch 2v2 and **Breach vs Defend** (attackers cut relays / carry fuel, defenders stop them), respawns, scoreboard, lag compensation | Private versus match playable end to end |
| MP8 Hardening: WebRTC transport, TURN, reconnect, ping display, basic cheat checks, load test | 4 players at <120 ms play 30 min without desync |

**Open decisions for Mursal before MP2:** max players (recommend 4), hosting budget for the relay/TURN server, whether accounts/friends lists are needed later.

**Order:** start after M2 (stable base). M3 playtest can run in parallel with MP0–MP1.

---

### M7: Mobile ✅

Built in `js/game/25-mobile.js`, covered by `tools/test/specs/08-mobile.js`. The move stick stays floating (it appears where the thumb lands); Left-handed moves its zone to the right half.

| Step | Done when |
|---|---|
| ✅ 7.1 Custom button layout: "Edit touch layout" in Settings. Drag fire, aim, reload, swap, jump, use, lean ◂ ▸ and pause. Per-button size and opacity. Snap to a grid, keep buttons inside the safe area, Reset to default | Layout saved in localStorage per orientation and restored after reload; mobile-viewport test drags a button, reloads, and finds it at the saved position |
| ✅ 7.2 Layout presets: Default, Left-handed (mirrored), Claw (4-finger) | Picking a preset moves every button; test checks one position per preset |
| ✅ 7.3 Fullscreen on mobile: show the Settings row on touch devices and request fullscreen on the first Deploy tap (Android Chrome); leaving fullscreen during play pauses the game. Verified with a stubbed API; real phone pending | Galaxy S25 Ultra enters fullscreen on Deploy, no browser bars during play |
| ✅ 7.4 Landscape: `screen.orientation.lock("landscape")` while fullscreen; "Rotate your phone" overlay in portrait that pauses the game | Rotating to portrait pauses and shows the overlay; back to landscape resumes |
| ✅ 7.5 iOS / installable app: `manifest.webmanifest` (`display: "fullscreen"`, `orientation: "landscape"`, icons 192/512), `apple-mobile-web-app-capable`, status-bar style, apple-touch-icon; `tools/site.js` copies them and checks the icon files. Real iPhone / Android install pending | Added to Home Screen on iPhone it opens fullscreen in landscape; Android shows "Install app" |
| ✅ 7.6 Real-device pass: safe-area insets (notch / punch-hole), button hit sizes, no accidental zoom or text selection, frame rate | Notes in §6 from a play session on the S25 Ultra |

Mursal tested it step by step on a real phone and confirmed it on 2026-12-08.

## 5. Working rules
- One step at a time from §4; no side features without adding them here first.
- Every change: run `npm test` (after M1.2), rebuild `dist/`, update this file.
- Bugs found while working go into §3 immediately, then get scheduled.

## 6. Playtest notes and balance log
**2026-12-07, Mursal, full campaign**
- Some guns are not accurate when holding fire while running → 🐞12, fixed (recoil stacking + moving spread)
- Bosses are just bigger versions of regular enemies, not custom-made → 🐞13, fixed (new models)
- Too many levels play the same: cut relays, hold area → 🐞14, fixed (6 new task types, 7 of 10 ops reworked)
- Second run needed on the new ops: Last Light alpha HP (442), Kennel Master dock HP (380, about 15 rifle hits), Storm Surge timers (95 / 165 / 235 s), Iron Gulls painting time (1.3 s), Saltline Zero Mule HP (420) and speed (1.5 m/s)

**2026-12-08, Mursal: balance and controls**
- B-90 feels too powerful → nerfed. Several guns feel the same and weak (no one-shot kills, small mags) → buffed with per-gun weak-point multipliers so each has a job
- No melee on mobile or desktop → implemented
- Wants a way to read scores and logs to analyse the game → run log + Stats screen + `tools/analyze.js`

| Gun | Before | Now | Why (Hard: Gull 55, Hound 170 HP) |
|---|---|---|---|
| B-90 | 30 dmg, 90 rd, 270 reserve, aim 0.32 s, moving hip spread 0.011 | 26 dmg, 60 rd, 180 reserve, aim 0.38 s, 0.016 | 2,700 damage per drum (3.5× the PAC-9); now 1,560 and it pays for the reload and the slow aim |
| Breaker-12 | 9 × 15 | 9 × 20 | Could not one-shot a Hound even point-blank; now 180 at point-blank |
| LR-3 | 64 dmg, ×2.2 weak | 75 dmg, ×3 weak | One shot drops a Gull; a weak-point hit drops a Hound on every difficulty |
| Harbor .44 | 88 dmg, ×2.2 weak | 88 dmg, ×2.6 weak | A weak-point hit (229) drops a Hound on every difficulty |
| Skiff | 15 dmg | 17 dmg | Hound in 10 body hits instead of 12 |

**2026-12-08, M4.2 enemy variants (first numbers, need a playtest)**
| Enemy | Numbers | Why |
|---|---|---|
| Shield Hound | Hound HP, front ±63° immune to bullets and melee, back ×1.6 | Forces a flank, a frag, or the takedown; the back bonus pays off the flank |
| Sniper drone | 36 HP, 30 m orbit, 1.35 s tracking laser + 0.3 s lock, 34 dmg (×(bolt dmg / 7)^0.6: 42 on Hard), 4.5–6.5 s cooldown | One big readable hit instead of chip damage; standing still is punished, moving or cover is safe |
| Mine-layer | 120 HP, a mine per 5 m, 4 per layer, 10 total, 2.2 m trigger, 0.55 s fuse, 4.5 m blast, 120 dmg (player takes half, ×(shot dmg / 5)^0.5) | Sprinting through gets you out of the blast; walking in costs about half your health on Hard |

**2026-12-09, Mursal, run log (36 runs, all Hard, touch)**
| Finding | Change |
|---|---|
| Saltline Zero won 1 of 29; median death about 50 s; Gulls 51% of damage | Hard Gull bolt 10 → 8 |
| Shield Hound killed only 4 times in 4 runs, "can't kill them with ammo" | Plate breaks after 102 damage (4 B-90 hits) |
| Sniper hits 43 each, 2 hits in 4 runs | Follows the Gull bolt: 37 |
| Skiff needs 10 trigger pulls per Hound | Not changed yet; check after the Gull change |

**2026-12-13, M4.3 and 4.7 first numbers (need a playtest)**
| System | Numbers | Why |
|---|---|---|
| Stealth | Hounds see 25 m in a 125° cone, Gulls 30 m in 150°; noticing takes 0.75 / 0.9 s; a Hound reports after 2.8 s, a Gull after 1.9 s; crouching cuts sight range to 58% | Time to react after a mistake: kill it before it reports and the yard stays quiet |
| Holdout bosses | 1850 / 2400 / 2950 HP at waves 5 / 10 / 15 | A check on the loadout every fifth wave |

**2026-12-13, Ultra frame cost** (Intel UHD laptop, 1830×824, same view, median of 5 passes)
| Preset | Released | Now |
|---|---|---|
| Ultra | 99.5 ms | 84.3 ms |
| High | 84.2 ms | 77.1 ms |
| Medium | 62.0 ms | 55.9 ms |

- The sea reflection and the shadow map now redraw on alternate frames instead of both every frame
- Ultra loads 2048 textures for asphalt, concrete and paint (208 MB instead of 112 MB, same load time) and may render up to 3× pixel density on phones. Textures load at start, so Settings offers a restart after a preset change
- The governor was checked with a simulated 120 Hz phone (45 FPS before → 87 FPS at 65% resolution) and not yet on a real one. The run log now carries the FPS, so the next export shows the truth

**2026-12-13, Low preset on a weak GPU** (Intel UHD laptop, 1830×824)
| Finding | Number |
|---|---|
| A quarter of the pixels saves only | 2.3 of 31.6 ms, so Low is limited by geometry, not resolution |
| Static level | 825k triangles, about 13 ms even at a tiny resolution |
| Duplicate vertices merged | level 2.01M → 0.96M vertices (86 → 46 MB), largest enemy 52k → 12k; about 0.4 s more loading |
| Frame time after the merge | 2–9% lower in all 12 views (Low 5–8%) |

- Tried and dropped: splitting the level into 16–30 m cells. Triangles fell by up to 18%, draw calls doubled, frame time did not improve
- What is left is triangle count, spread over hundreds of props (containers are the largest group at about a third). Cheaper distant containers are the next candidate, if phone logs show the same limit

**2026-12-07, Mursal, Galaxy S25 Ultra (mobile build)**
- Editor panel covered buttons so they could not be moved → 🐞9, fixed
- Wants to choose hold vs tap for peek and aim → 🐞10, fixed (crouch too)
- No crouch button on mobile → 🐞11, fixed
