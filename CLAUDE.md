# Saltline: notes for working on the code

README.md is for players and visitors. Technical details go here. This repository is public, so never put secrets or personal details in either file.

## Rules

- There is no build step while developing and no module system. The scripts are classic `<script>` tags that share one global scope, loaded in the order `index.html` lists them. `99-boot.js` must stay last. Add a new file to `index.html` before it.
- Don't open `js/vendor/three.js` (minified Three.js).
- Write no code comments.
- Load nothing from other servers. A stalled Google Fonts request used to stop the game from starting, so the fonts live in `fonts/`. Every spec fails if the page makes an outside request.
- Cover behaviour changes with a spec in `tools/test/specs/`, and run all of them before a release. The full suite slows a laptop down for half an hour, so push a branch, open a pull request and let CI run it; run only the specs you need locally.
- Every push to `main` is a release: Vercel promotes it to https://saltline.mursal.dev only after the CI `test` job passes. CI runs the specs against the published build, in the parallel groups listed in `tools/test/groups.js` (add new specs there), and a new push cancels the run in progress, so push finished work together.

## Commands

| Command | What it does |
|---|---|
| `npm test` | All specs in a headless browser (Edge on Windows, Chrome elsewhere; override with `SALTLINE_BROWSER`) |
| `npm test -- <spec> [spec...]` | Only those specs, named after the files in `tools/test/specs/` without the number |
| `npm run test:dist` | Builds `dist/Saltline.html` and checks it |
| `npm run build:site` | Writes `site/`, which is all that gets published: the game scripts joined and minified into one file, Three.js, the CSS and the fonts as their own files, each with a content hash in its name so browsers can cache it for a year |
| `npm run test:site` | Builds `site/` and checks it. Set `SALTLINE_BUILD=site` to run any other spec against it |
| `node tools/accuracy.js [gunId...]` | Hit % and camera climb per gun while holding fire |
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
| `00-low-look.js` | The short shader pieces of the Low preset, and the flat light of each room on Low | `SLLowLook.pick(low, full)`, `lightRoom` |
| `00-render.js` | Renderer, post-processing, sky, exposure, thunder flash, switching between the Low look and the full one | `render.exposure`, `render.sun`, `render.post.saturation`, `prepareLook`, `changeLook` |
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
| `18-gun-models.js` | Procedural models for the 7 new guns | `SLGeo`, `SLGunModels` |
| `19-arsenal.js` | Gun table (stats, model, tint, unlock) and equip logic | `SLArsenal.GUNS`, `equip` |
| `20-operations.js` | 13 operations (area, tasks, weather, enemy mix, par, time limit), extra relay sites D–H in the yard and 1–3 on the ship, top HUD container | `SLOperations.OPS`, `RELAYS`, `tasksOf`, `hudTop` |
| `21-campaign.js` | Progress (localStorage `saltline.campaign.v1`), unlocks, home screen, operation select, loadout, debrief | `SLCampaign` |
| `22-missions.js` | Task runner and the original task types: relays, fuel, hostage, uplink/defend, charges, boss | `SLMissions` |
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
| `38-governor.js` | Measures the screen's refresh rate and adjusts resolution and preset to hold it; at boot, loads the saved preset, or Low when the last two starts failed | `SLGovernor` |
| `39-briefing.js` | Map on the op card for both areas: the yard from the level boxes, the ship from `SLShip.outline()`, pins numbered like the objectives | `SLBriefing` |
| `40-cues.js` | Boss music loop, a cue for the next objective, hostage voices (all synthesised) | `SLCues` |
| `41-weld.js` | Merges identical vertices after static geometry, enemies and the skyline are built | `SLWeld` |
| `42-scope.js` | Magnifying scope: view angle, aim speed, scope picture, when the gun model hides | `SLScope` |
| `43-areas.js` | The two play areas and the swap between them: one is built at a time, the other is disposed. A failed build brings the previous area back | `SLAreas.ensure(id)`, `register`, `current`, `exit` |
| `44-ship-deck.js` | The Kittiwake: hull, containers, crane, rails, spawns, nav shape, sway | `SLShip`, `SPOTS`, `outline` |
| `45-ship-interior.js` | Crew block of the ship: rooms, doors, stairs, bridge | `SLShipInterior.build` |
| `46-frame-cost.js` | Depth-only first pass, so hidden surfaces are not shaded (desktop only), and the warm-up that draws everything once behind the loading screen so no shader compiles during play | `SLDepthFirst`, `SLWarmup` |
| `60-level-cells.js` | On Low, skips the parts of the level outside the view: sorts each merged mesh by 8 m cells and draws only the visible ranges | `SLLevelCells` |
| `99-boot.js` | Boot sequence | `cL` |

Tuning constants in `15-menu.js`:

| Constant | Contents |
|---|---|
| `xi` | Base flow |
| `lb` | Difficulty presets |
| `cs` | Holdout settings |
| `Vu` | Radio lines |

Grenades, enemy variants and stealth keep their numbers in a `SPEC` object at the top of `29-throwables.js`, `30-variants.js` and `32-stealth.js`. Melee uses `MELEE` in `12-weapons.js`.

## How it fits together

- **Areas:** only one area exists at a time. `SLAreas.ensure(id)` disposes the current one and builds the other behind the loading screen. If the build fails, the previous area comes back and the menu shows a message. Read `n.level` when you need it and don't keep a copy, because it is replaced on every swap.
- **Saves:** `localStorage`, under `saltline.campaign.v1`, `saltline.settings.v1`, `saltline.runs` and `saltline.holdout.best` (`.ship` for the ship). Old saves must keep working. Saves from before Act IV that had reached Saltline Zero keep it unlocked through the `open` list.
- **Variants:** `SLVariants.assign` turns every Nth spawn of the base type into a variant, from `mods.variants` in an operation (`{ shield: 3 }` is every third Hound) or from `HOLDOUT` by wave.
- **Graphics:** the governor aims at the screen's refresh rate. It lowers the resolution first (down to 65%), then settles for 60 FPS, then drops the preset. Texture size is fixed at start, so a preset change can need a restart. The game starts on Low until the player picks a preset (`quality` in `tL`, `14-hud.js`), and the governor never raises one. On Low the canvas is as small as the scene, at most one megapixel: weak chips need milliseconds to fill a bigger one, and it shows no more detail.
- **Low look:** on weak chips most of a frame goes into light, so Low has its own short shaders: the sun, one light from the sky, and in the first box of `interiorBoxes` a flat light plus four lamps taken from `shedLights` (`lightRoom`). It has no point lights, so gunfire and explosions light nothing, and no reflections, puddle mirrors, ambient occlusion or light shafts. The hemisphere light `sky-light` is only on in Low, and `NUM_HEMI_LIGHTS > 0` picks the short path in every shader, so put both versions of new shader code through `SLLowLook.pick(low, full)`. The shadow map is drawn once per area, and again when a barrel blows up or comes back. It holds only the level, the backdrop and the barrels, so nothing that moves has a shadow on Low.
- **Switching presets:** Low and the other presets use different shaders, and both sets must be compiled and drawn once before play. A start on Medium or higher prepares Low as well (`prepareLook`), because the governor can drop to it in a fight. A start on Low prepares only Low; the first switch to a higher preset loads the rest behind the loading screen (`changeLook`).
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

Guns unlock by the number of cleared operations (`unlock` in `19-arsenal.js`):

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
| `failText` (optional) | Death reason when the time limit runs out |
| `radio` (optional) | `{intro, all, done}` |

## Task types

Tasks run in order. The op finishes when the last task is done and any freed hostage is aboard.

| Type | Spec |
|---|---|
| `relays` | `{type: "relays", ids: ["relay_a", ...]}` |
| `fuel` | `{type: "fuel", cans: [[x, z], ...]}`: carry each can (sidearm only, slower) and pour it at the boat |
| `hostage` | `{type: "hostage", pos: [x, z], rot, name, where, freed}`: free them, then they follow you; enemies with line of sight and explosions hurt them |
| `uplink` | `{type: "uplink", pos: [x, z], radius, seconds, waveEvery, mast, label, short, reachText, holdText, barText, pausedText, radio}`: hold the zone |
| `charges` | `{type: "charges", targets: [[x, z, rot], ...], fuse}` |
| `boss` | `{type: "boss", kind: "mastiff" \| "albatross", pos: [x, z], yaw}` |
| `elim` | `{type: "elim", pos: [x, z], radius, enemies: {hound, gull}, label, reveal, enterMsg, radio}`: a group guards the area; kill them all. Markers show each one after `reveal` seconds in the area or when two are left |
| `hunt` | `{type: "hunt", targets: [[x, z], ...], name, hpMul, ping, roam, escorts: ["hound"], radio}`: armored hounds with a red crest; far markers show the last ping (every `ping` s), near ones track live |
| `nests` | `{type: "nests", sites: [[x, z, rot], ...], hp, every, maxOut, wake, radio}`: kennel docks print a Hound every `every` s while the player is within `wake` m; shoot or blow them up |
| `defuse` | `{type: "defuse", bombs: [[x, z, rot, seconds], ...], hold, label, failText, radio}`: each charge has its own timer; one reaching zero fails the op |
| `recon` | `{type: "recon", targets: [[x, z, rot], ...], time, range, unit, radio}`: aim down sights at each mast top with line of sight for `time` s; then a strike destroys them |
| `payload` | `{type: "payload", from: [x, z], to: [x, z], speed, hp, radius, label, radio, doneLine, failText}`: the Mule follows the nav path while the player is within `radius` m and no hostile is within 6 m; enemy fire and explosions damage it; hold F beside it to repair below 70% |

## Add a gun

Append an entry to `GUNS` in `19-arsenal.js`. Use `def` to override the base rifle or pistol stats. It supports `pellets`, `falloff`, `burst`, `burstGap`, `auto`, `rpm`, `damage`, `magSize`, `reserve`, `spread` and `zoom` (a magnifying scope: `zoom: 3` shows the target 3× larger than from the hip).

For a new model, add a builder to `SLGunModels` that returns `{B: buckets, muzzle}`. Keep every part below the sight line (rifle y 0.069, pistol y 0.0165) so ADS stays clear. A gun with `zoom` hides its model behind the scope picture; return `ownSight: true` from its builder to drop the glowing dot.
