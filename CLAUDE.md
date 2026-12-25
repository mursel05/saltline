# Saltline: notes for working on the code

README.md is for players and visitors. Technical details go here. This repository is public, so never put secrets or personal details in either file.

## Rules

- There is no build step while developing and no module system. The scripts are classic `<script>` tags that share one global scope, loaded in the order `index.html` lists them. `99-boot.js` must stay last. Add a new file to `index.html` before it.
- Don't open `js/vendor/three.js` (minified Three.js).
- Write no code comments.
- Load nothing from other servers. A stalled Google Fonts request used to stop the game from starting, so the fonts live in `fonts/`. Every spec fails if the page makes an outside request.
- Cover behaviour changes with a spec in `tools/test/specs/`.
- **Run the full suite in GitHub Actions, never on the laptop**, where it takes half an hour and slows everything down. Push the branch and open a draft pull request as soon as it has a commit; every push to it runs all specs. Locally, run only the spec for the part you are changing. This also applies to plans and subagents.
- Every push to `main` is a release: Vercel promotes it to https://saltline.mursal.dev only after the CI `test` job passes. CI runs the specs against the published build, in the parallel groups listed in `tools/test/groups.js` (add new specs there), and a new push cancels the run in progress, so push finished work together.

## Commands

| Command | What it does |
|---|---|
| `npm test` | All specs, meant for CI, in a headless browser (Edge on Windows, Chrome elsewhere; override with `SALTLINE_BROWSER`) |
| `npm test -- <spec> [spec...]` | Only those specs, named after the files in `tools/test/specs/` without the number |
| `npm run test:dist` | Builds `dist/Saltline.html` and checks it |
| `npm run build:site` | Writes `site/`, which is all that gets published: the game scripts joined and minified into one file, Three.js, the CSS and the fonts as their own files, each with a content hash in its name so browsers can cache it for a year |
| `npm run test:site` | Builds `site/` and checks it. Set `SALTLINE_BUILD=site` to run any other spec against it |
| `node tools/accuracy.js [gunId...]` | Hit % and camera climb per gun while holding fire |
| `node tools/bot/run.js <op[,op]\|all> [runs] [standard\|hard\|brutal] [--gun=<id>] [--careful] [--out=<file.jsonl>]` | A bot plays operations from start to results. Compare operations with each other: it is weak at bosses, so its win rate is not a person's |
| `node tools/boss-shots.js <outDir> [names...]` | Boss screenshots with the AI frozen |
| `node tools/analyze.js <log.json> [--diff=hard]` | Balance report from a log exported on the in-game Stats screen |
| `node tools/icons.js` | Renders the app icons |

- Don't take screenshots or measure speed while specs run: both get slow enough to time out.
- Specs read the files as they are on disk. To keep editing during a long run, copy the project and test the copy.

## Debugging

| URL parameter | Effect |
|---|---|
| `?unlockall=1` | Unlocks every operation and gun |
| `?mode=holdout` | Starts in Holdout |
| `?autostart=1` | Skips the title screen |
| `?noaudio=1` | Mutes audio |
| `?q=low` | Sets the graphics preset |

`window.__G` is the game context: `game` (the director: `start({skipIntro, mode})`, `debugCut()`, `run`), `weapon`, `level`, `player`, `enemies`, `render`.

## Where things live

Compass: −z is north, +x is east. The ship's bow points east.

| File | What it holds | Key symbols |
|---|---|---|
| `css/ui.css` | All menu and HUD styles; campaign styles at the end | `.sl-*` |
| `00-render.js` | Renderer, post-processing, sky, exposure, thunder flash | `render.exposure`, `render.sun`, `render.post.saturation` |
| `01-materials.js` | Procedural textures, decals, material library | `$i` (prop collider) |
| `02-props.js` | Containers, cranes, props, relay node | `G_` relay with `userData.setState("live"\|"cutting"\|"cut")` |
| `03-level.js` | Port layout, relay placement, spawns, extraction | `Pg` (level build), `objectives`, `relaysAll` |
| `04-backdrop.js` | Ships, skyline, gulls | |
| `05-water-weather.js` | Sea, wet ground, rain | `ground.setRain(0..1)` |
| `06-fx.js` | Particles, tracers, shells, decals | |
| `07-audio-synth.js` | Procedural sound and music synthesis | |
| `08-audio.js` | Audio engine and event wiring | `weapon:fire` uses `pitch`/`gain` |
| `09-input.js` | Keyboard, mouse, touch, gamepad | |
| `10-combat.js` | Player health, hitscan, explosives | `playerShot(..., {damage, range, falloff})` |
| `11-weapon-models.js` | PAC-9/PAC-4 geometry, weapon shader, geometry helpers | `Mt`, `h0`, `Q0`, `b0`, `Tr` |
| `12-weapons.js` | Viewmodel rigs and weapon system: fire, reload, ADS, burst, pellets | `I5`, `rigs.rifle` / `rigs.pistol` |
| `13-enemies.js` | Gull drone and Hound rigs, AI, enemy manager | `enemies.TUNE` |
| `14-hud.js` | HUD, settings storage | `setRelays`, `setTally`, `setMarkers` |
| `15-menu.js` | Menu screens; tuning constants | `hT` menu; constants below |
| `16-director.js` | Mission/holdout flow, waves, relay cutting, debrief; binds `SLMissions` | `pT`, `finishObjectives`, `missionFail` |
| `18-gun-models.js` | Procedural models for the guns unlocked in the campaign | `SLGeo`, `SLGunModels` |
| `19-arsenal.js` | Gun table (stats, model, tint, unlock) and equip logic | `SLArsenal.GUNS`, `equip` |
| `20-operations.js` | 13 operations (area, tasks, weather, enemy mix, par, time limit), extra relay sites D–H in the yard and 1–3 on the ship, top HUD container | `SLOperations.OPS`, `RELAYS`, `tasksOf`, `hudTop` |
| `21-campaign.js` | Progress (localStorage `saltline.campaign.v1`) and its migration, unlocks, home screen, operation select, loadout, debrief | `SLCampaign` |
| `22-missions.js` | Task runner and the original task types: relays, fuel, hostage, uplink/defend, charges, boss, escape | `SLMissions` |
| `23-bosses.js` | Mastiff (heavy walker) and Albatross (shielded gunship) bosses | `SLBosses` |
| `24-pickups.js` | Ammo and health drops from kills | `SLPickups` |
| `25-mobile.js` | Touch layout editor and presets, fullscreen on deploy, landscape lock, rotate-to-landscape pause | `SLMobile` |
| `26-boss-models.js` | Custom Mastiff and Albatross models, hit zones, shared model helpers (`parts`) | `SLBossModels` |
| `27-mission-types.js` | Task types elim, hunt, nests, defuse, recon, payload and their models (kennel dock, surge charge, roost mast, Mule, grid core) | `SLMissionTypes` |
| `28-stats.js` | Run log (localStorage `saltline.runs`, last 500 runs), Stats screen, Export/Copy. Per gun: shots, hits, damage dealt, time in hand, aimed and hip hits, hits and kills by distance, reloads, shield blocks and the gun's stats at the time. Counts from `weapon:trigger`, which fires before the bullet lands; `weapon:fire` comes after | `SLStats` |
| `29-throwables.js` | Frag and smoke grenades: counts, cooking, flight and bounces, smoke clouds that block enemy sight, HUD counter | `SLThrow` |
| `30-variants.js` | Enemy variants on the Gull and Hound pools: Shield Hound, sniper drone, mine-layer and its mines; which ops and Holdout waves get them | `SLVariants` |
| `31-perf.js` | Performance overlay (FPS, frame time, main-thread load, JS heap, draw calls, render resolution), toggled in Settings and saved in `saltline.perf` | `SLPerf` |
| `32-stealth.js` | Stealth opener: sight, hearing, bodies, the alarm and its response wave, HUD state | `SLStealth` |
| `36-install.js` | Install app button and the steps for browsers without a prompt | `SLInstall` |
| `37-people.js` | Hostage models (head, face texture, body) | `SLPeople.build` |
| `38-governor.js` | Measures the screen's refresh rate and adjusts resolution and preset to hold it; at boot, loads the saved preset or picks one from the graphics chip | `SLGovernor`, `presetFor` |
| `39-briefing.js` | Map on the op card for both areas: the yard from the level boxes, the ship from `SLShip.outline()`, pins numbered like the objectives | `SLBriefing` |
| `40-cues.js` | Boss music loop, a cue for the next objective, hostage voices (all synthesised) | `SLCues` |
| `41-weld.js` | Merges identical vertices after static geometry, enemies and the skyline are built | `SLWeld` |
| `42-scope.js` | Magnifying scope: view angle, aim speed, scope picture, when the gun model hides | `SLScope` |
| `43-areas.js` | The two play areas and the swap between them: one is built at a time, the other is disposed. A failed build brings the previous area back | `SLAreas.ensure(id)`, `register`, `current`, `exit` |
| `44-ship-deck.js` | The Kittiwake: hull, containers, crane, rails, spawns, nav shape, sway. `SLShip.lean` adds degrees of starboard list to the camera only: the deck never moves during play, and turning sway off removes the lean too. The `escape` task sets it and resets it to 0 when it ends for any reason; after a death the director eases it out | `SLShip`, `SPOTS`, `outline`, `lean` |
| `45-ship-interior.js` | Crew block of the ship: rooms, doors, stairs, bridge | `SLShipInterior.build` |
| `46-frame-cost.js` | Depth-only first pass, so hidden surfaces are not shaded (desktop only), and the warm-up that draws everything once behind the loading screen so no shader compiles during play | `SLDepthFirst`, `SLWarmup` |
| `47-island.js` | The island east of the ship: outline, fade, size and signal light. It hangs in the scene, not in the level, so an area swap or a sinking ship does not move it. Every run, quit and area swap resets it | `SLIsland.begin(mode)`, `set(0..1)`, `signal(on)`, `lampAt()` |
| `48-scenes.js` | Short camera scenes between the exit and the results (game state `scene`): player, skipping, `departure` (the boat leaves the quay) and `sinking` (the ship goes down, the island signals). A scene can be skipped at any moment, so `end` has to restore everything `frame` moves: `sinking` puts back the ship, the barrels and the sea outline | `SLScenes.register`, `play`, `stop` |
| `53-special-fire.js` | Registry for guns that do not fire bullets: a gun with `def.fire` hands its shot to the fire registered under that name, which hurts enemies with `combat.hitEnemy`. `fly` moves a projectile and reports the walls, enemies, mines and sea in its path | `SLSpecialFire`, `fly` |
| `54-harpoon.js` | HP-1 Gaff bolts: flight, piercing, sticking, falling and picking them up | `SLHarpoon.bolts`, `SPEC` |
| `55-launcher.js` | GL-4 Depth Charge grenades: flight, one bounce, fuse and blast (through `SLThrow.blast`). A direct hit on a boss costs it the full damage | `SLLauncher.grenades`, `SPEC` |
| `56-arc-coil.js` | AC-2 Livewire beam: target, jumps to nearby enemies, the contact time that stuns, arc meshes, hum and coil glow | `SLArcCoil.SPEC` |
| `99-boot.js` | Boot sequence | `cL` |

Tuning constants in `15-menu.js`:

| Constant | Contents |
|---|---|
| `xi` | Base flow |
| `lb` | Difficulty presets |
| `cs` | Holdout settings |
| `Vu` | Radio lines |

The bot's skill is the `LIM` object at the top of `tools/bot/player.js` (reaction, turn speed, aim error, bursts, when it retreats). `--careful` makes it clear enemies before moving a hostage.

Grenades, enemy variants, stealth and the three special guns keep their numbers in a `SPEC` object at the top of `29-throwables.js`, `30-variants.js`, `32-stealth.js` and `54-harpoon.js` to `56-arc-coil.js`. Melee uses `MELEE` in `12-weapons.js`.

## How it fits together

- **Areas:** only one area exists at a time. `SLAreas.ensure(id)` disposes the current one and builds the other behind the loading screen. If the build fails, the previous area comes back and the menu shows a message. Read `n.level` when you need it and don't keep a copy, because it is replaced on every swap.
- **Saves:** `localStorage`, under `saltline.campaign.v1`, `saltline.settings.v1`, `saltline.runs` and `saltline.holdout.best` (`.ship` for the ship). Old saves must keep working. The campaign save is at version 3. On load, `migrate` in `21-campaign.js` turns versions 1 and 2 into it: operations that were unlocked in the old order stay unlocked through the `open` list, cleared ones stay cleared, and best times go for the four operations whose content changed (`CHANGED_OPS`). `gunCredit` counts the removed operations (`CUT_OPS`) the player had cleared. If you remove, move or rebuild an operation, raise the version and extend `migrate`.
- **Variants:** `SLVariants.assign` turns every Nth spawn of the base type into a variant, from `mods.variants` in an operation (`{ shield: 3 }` is every third Hound) or from `HOLDOUT` by wave.
- **Graphics:** the governor aims at the screen's refresh rate. It lowers the resolution first (down to 65%), then settles for 60 FPS, then drops the preset. Texture size is fixed at start, so a preset change can need a restart. Until the player picks a preset, every start gets one from the chip's name (`presetFor`): Low for weak chips and High for strong ones. A name that says nothing gets Medium, because Brave hides the real one. The governor never raises a preset, so a strong PC with a hidden name stays on Medium until the player changes it. On Low the canvas stops at 1080p: the scene has fewer pixels than that, and a 4K canvas costs 4 ms per frame for slightly crisper edges.
- **Stun:** `enemies.stun(enemy, seconds)` returns false for bosses, dead or passive enemies and while immune (4 s after a stun ends). A stunned enemy (`enemy.stunned`) does not move, watch or shoot, drops its attack token and its warning eye, and does not store up the push of the hits it takes. The body and footstep checks in `32-stealth.js` do not look at `stunned`: a stunned enemy can still find a body, which starts the countdown to the alarm, and footsteps can send a Hound that was on patrol to investigate once it wakes. A countdown that was already running goes on too. Code that lets an enemy hurt something on its own has to check `stunned`.
- **Shaders:** every shader must exist before play starts, because compiling one mid-fight freezes the game. `SLWarmup` draws all objects plus a set of sample meshes behind the loading screen. If the `first-use` spec reports a late shader, add a matching sample to `samples()` in `46-frame-cost.js`. Compile shaders together before drawing with them (`compileFor` in `00-render.js`, `compileBakers` in `01-materials.js`): one at a time, a first visit takes over 30 seconds. Texture shaders write one output per pass, because Direct3D compiles shaders with several outputs a second time on first draw. Mark a texture set `rare` in `p_` if neither area uses it; the `startup-shaders` spec checks this.
- **Passes:** a frame draws the scene several times (depth, world, gun, shadows, reflection). Positions are worked out once, at the start of `frame()`. The gun is drawn through `gunScene`, the same scene with its own set of lights: when both shared one set, Three.js checked about 100 materials again in every frame. Point lights run in a loop that skips the ones that do not reach a surface. A shader then holds the light code once instead of once per light, which makes a first visit load faster, but point lights cannot cast shadows. The number of lights is part of every shader, so give a new area four lamps like the other two; otherwise a swap between areas compiles all shaders again.
- **Phones:** the first tap enters full screen and locks landscape. iPhone Safari has no full-screen API for pages, so it needs Add to Home Screen.
- **Campaign hooks:** the director calls into the campaign at these points.

| Director step | Calls |
|---|---|
| Run reset (`Q`) | `SLOperations.beforeReset` (relay subset, weather, radio) and `SLArsenal.equip` |
| `h` | `applyTuning` (waves, patrol, enemy HP/damage) |
| Every frame | `SLOperations.update` (thunder, time limit) |
| Debrief (`P`) | `SLCampaign.complete` |
| Menu actions | `nextop`, `totitle` |

Guns unlock by the number of cleared operations plus `gunCredit` (`unlock` in `19-arsenal.js`). The credit keeps guns that were earned with operations that no longer exist; it does not count in the campaign progress:

| Operations cleared | Guns unlocked |
|---|---|
| 1 | VX-7, Skiff MP |
| 2 | Breaker-12 |
| 3 | LR-3 |
| 4 | Harbor .44, SR-6 |
| 5 | TR-3 |
| 6 | B-90 |

## Add an operation

Append an entry to `OPS` in `20-operations.js` with these fields:

| Field | Value |
|---|---|
| `id`, `name`, `clock` | Identity and in-game time |
| `tasks` | Ordered list of task specs (see below) |
| `area` (optional) | `"ship"`; the yard when left out |
| `premise`, `card`, `brief` | Briefing text |
| `par` | `[fastSeconds, okSeconds]` |
| `debrief` | Debrief title |
| `atmos` (optional) | `{rain, exposure, saturation, sun, thunder}` |
| `mods` (optional) | `{patrol, waveAdd, only: "gull"\|"hound", gullShare, maxAliveAdd, pursuitAdd, hpMul, dmgMul}` |
| `timeLimit` (optional) | Seconds |
| `scene` (optional) | Id of a scene in `48-scenes.js` that plays before the results |
| `island` (optional) | `"reveal"`: fades in over 8 seconds after the last objective while the rain eases off. `"near"`: there from the start, 1.8 times larger. Hidden when left out |
| `failText` (optional) | Death reason when the time limit runs out |
| `radio` (optional) | `{intro, all, done}` |

## Task types

Tasks run in order. The op finishes when the last task is done and any freed hostage is aboard.

| Type | Spec |
|---|---|
| `relays` | `{type: "relays", ids: ["relay_a", ...]}` |
| `fuel` | `{type: "fuel", cans: [[x, z], ...]}`: carry each can (sidearm only, slower) and pour it at the boat |
| `hostage` | `{type: "hostage", pos: [x, z], rot, name, where, freed}`: free them, then they follow you; enemies with line of sight and explosions hurt them |
| `uplink` | `{type: "uplink", pos: [x, z], radius, seconds, waveEvery, mast, label, short, reachText, holdText, barText, pausedText, radio, loud, afterEscort}`: hold the zone. `loud: true` ends the quiet part when the hold starts, without an alarm. With `afterEscort`, the hold does not start, sends no waves and shows that text while a freed hostage is still walking to the exit |
| `charges` | `{type: "charges", targets: [[x, z, rot], ...], fuse}`. With `arm: true` there are no generators, no fuse and no explosion: the task ends when every charge is planted, and the charges stay in view. `unit` is where they go in the texts (`"hull"`) |
| `boss` | `{type: "boss", kind: "mastiff" \| "albatross", pos: [x, z], yaw, wake}`. With `wake`, the Mastiff stands still until the player is within that many metres or shoots it |
| `escape` | `{type: "escape", pos: [x, z], seconds, lean, failText, radio, litRadio}`: hold at the detonator to light the fuses, then reach the exit before the countdown ends. Harmless explosions follow the player and the view leans up to `lean` degrees. `litRadio` replaces any queued radio line when the fuses are lit. An operation that ends with this task does not get the generic `radio.all` line about the quay ladder, because the player is already at the exit. A `radio.all` of its own still plays. Ship only |
| `elim` | `{type: "elim", pos: [x, z], radius, enemies: {hound, gull}, label, reveal, enterMsg, radio}`: a group guards the area; kill them all. Markers show each one after `reveal` seconds in the area or when two are left |
| `hunt` | `{type: "hunt", targets: [[x, z], ...], name, hpMul, ping, roam, escorts: ["hound"], radio}`: armored hounds with a red crest; far markers show the last ping (every `ping` s), near ones track live |
| `nests` | `{type: "nests", sites: [[x, z, rot], ...], hp, every, maxOut, wake, blockPaths, radio}`: kennel docks print a Hound every `every` s while the player is within `wake` m; shoot or blow them up. With `blockPaths` (for narrow lanes) Hounds walk around a standing dock, and a wrecked one falls flat so everyone can walk over it |
| `defuse` | `{type: "defuse", bombs: [[x, z, rot, seconds], ...], hold, label, failText, radio}`: each charge has its own timer; one reaching zero fails the op |
| `recon` | `{type: "recon", targets: [[x, z, rot], ...], time, range, unit, radio}`: aim down sights at each mast top with line of sight for `time` s; then a strike destroys them |
| `payload` | `{type: "payload", from: [x, z], to: [x, z], speed, hp, radius, label, radio, doneLine, failText}`: the Mule follows the nav path while the player is within `radius` m and no hostile is within 6 m; enemy fire and explosions damage it; hold F beside it to repair below 70% |

## Add a gun

Append an entry to `GUNS` in `19-arsenal.js`. Use `def` to override the base rifle or pistol stats. It supports `pellets`, `falloff`, `burst`, `burstGap`, `auto`, `rpm`, `damage`, `magSize`, `reserve`, `spread` and `zoom` (a magnifying scope: `zoom: 3` shows the target 3× larger than from the hip). `fire` names a special fire in `SLSpecialFire` that replaces the bullets, `reloadTime` stretches the reload to that many seconds and pressing fire cannot cut it short, `charge: {cooldown, refill, delay}` turns the magazine into heat (no reload: it refills at `refill` a second once `delay` s have passed without a shot, and at 0 the gun is off for `cooldown` s and then full), and `carry: {max, box}` sets the most spare ammo and what an ammo box gives. `sound: false` leaves the shot silent while enemies still hear it, and `hitSparks` (0 to 1) thins the sparks a hit throws, for a gun that hits many times a second. A gun with `unlockAfter` (an operation id) instead of `unlock` opens when that operation is cleared, and stays out of the loadout while no such operation exists.

For a gun that does not fire bullets:

1. Add a file after `53-special-fire.js` that calls `SLSpecialFire.register(name, {init, fire, update, clear})`, and list it in `index.html` before `99-boot.js`.
2. `fire(shot)` gets `{id, gun, ads, origin, dir, muzzle, def}`. Pass `shot` on to `combat.hitEnemy` (or `SLThrow.blast`), so hits count for that gun even after a swap.
3. Move projectiles with `SLSpecialFire.fly`, and make `clear` remove everything and stop every sound: it runs on restart, quit and area swaps.
4. Give the gun `def.fire: name`, and add a spec and its name in `tools/test/groups.js`.

For a new model, add a builder to `SLGunModels` that returns `{B: buckets, muzzle}`. Keep every part below the sight line (rifle y 0.069, pistol y 0.0165) so ADS stays clear. A `B.tip` bucket becomes a mesh named `<id>-tip` that `SLArsenal.showTip` hides, for a gun whose loaded round shows. A gun with `zoom` hides its model behind the scope picture; return `ownSight: true` from its builder to drop the glowing dot.
