# Saltline

Browser FPS on a procedurally generated container port and a cargo ship at sea. There's no build step: open `index.html` directly. The scripts are classic `<script>` tags that share one global scope, loaded in the order `index.html` lists them. `99-boot.js` must stay last.

## Run

- Live: https://saltline.mursal.dev (Vercel project `saltline`; every push to `main` deploys, PRs get preview URLs). `npm run build:site` copies `index.html`, `manifest.webmanifest`, `icons/`, `css/`, `js/` into `site/`, which is all that gets published.

- Play: open `index.html` (file:// works).
- Single-file build for sharing: `npm run build` writes `dist/Saltline.html`.
- Tests: `npm install` once, then `npm test` (headless Edge on Windows, Chrome elsewhere; override with `SALTLINE_BROWSER`). `npm test -- <spec>` runs one spec (`ui`, `missions`, `bosses`, `failures`, `systems`, `regressions`, `mobile`, `accuracy`, `mission-types`, `melee-stats`, `throwables`, `variants`, `stealth`, `holdout-bosses`, `player-reports`, `briefing`, `cues`, `weld`, `scope`, `areas`, `ship`, `ship-ops`); `npm run test:dist` builds and checks the single file.
- Plan and status: [ROADMAP.md](ROADMAP.md).
- Tools: `node tools/accuracy.js [gunId...]` prints hit % and camera climb per gun while holding fire (standing, walking, hip, aimed); `node tools/boss-shots.js <outDir> [names...]` renders boss screenshots with the AI frozen; `node tools/analyze.js <saltline-log.json> [--diff=hard]` turns a log exported from the in-game Stats screen into a balance report (win rate and losses per op, task durations, per-gun hit %, trigger pulls and seconds to kill each enemy type, damage taken by source, flags).
- URL params:

  | Param | Effect |
  |---|---|
  | `?unlockall=1` | Unlocks every operation and gun |
  | `?mode=holdout` | Starts in holdout mode |
  | `?autostart=1` | Skips the title screen |
  | `?show=weapon` | Weapon showcase |
  | `?noaudio=1` | Mutes audio |
  | `?q=low` | Low graphics quality |

- Debug handle: `window.__G` is the game context. Useful members:
  - `__G.game` is the director. Call `start({skipIntro, mode})` or `debugCut()`, or read `run`.
  - `__G.weapon`, `__G.level`, `__G.player`, `__G.enemies`, `__G.render`.

## Where things live

Read only the file you need. Don't open `js/vendor/three.js` (minified Three.js) or `legacy/` (archived v8 build).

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
| `28-stats.js` | Run log (localStorage `saltline.runs`, last 200 runs), Stats screen, Export/Copy | `SLStats` |
| `29-throwables.js` | Frag and smoke grenades: counts, cooking, flight and bounces, smoke clouds that block enemy sight, HUD counter | `SLThrow` |
| `30-variants.js` | Enemy variants on the Gull and Hound pools: Shield Hound, sniper drone, mine-layer and its mines; which ops and Holdout waves get them | `SLVariants` |
| `31-perf.js` | Performance overlay (FPS, frame time, main-thread load, JS heap, draw calls, render resolution), toggled in Settings and saved in `saltline.perf` | `SLPerf` |
| `32-stealth.js` | Stealth opener: sight, hearing, bodies, the alarm and its response wave, HUD state | `SLStealth` |
| `36-install.js` | Install app button and the steps for browsers without a prompt | `SLInstall` |
| `37-people.js` | Hostage models (head, face texture, body) | `SLPeople.build` |
| `38-governor.js` | Measures the screen's refresh rate and adjusts resolution and preset to hold it; loads the saved preset at boot | `SLGovernor` |
| `39-briefing.js` | Map on the op card for both areas: the yard from the level boxes, the ship from `SLShip.outline()`, pins numbered like the objectives | `SLBriefing` |
| `40-cues.js` | Boss music loop, a cue for the next objective, hostage voices (all synthesised) | `SLCues` |
| `41-weld.js` | Merges identical vertices after static geometry, enemies and the skyline are built | `SLWeld` |
| `42-scope.js` | Magnifying scope: view angle, aim speed, scope picture, when the gun model hides | `SLScope` |
| `43-areas.js` | The two play areas and the swap between them: one is built at a time, the other is disposed. A failed build brings the previous area back | `SLAreas.ensure(id)`, `register`, `current`, `exit` |
| `44-ship-deck.js` | The Kittiwake: hull, containers, crane, rails, spawns, nav shape, sway | `SLShip`, `SPOTS`, `outline` |
| `45-ship-interior.js` | Crew block of the ship: rooms, doors, stairs, bridge | `SLShipInterior.build` |
| `99-boot.js` | Boot sequence | `cL` |

The tuning constants in `15-menu.js`:

| Constant | Contents |
|---|---|
| `xi` | Base flow |
| `lb` | Difficulty presets |
| `cs` | Holdout settings |
| `Vu` | Radio lines |

## Campaign

- Title: **Campaign** opens the operation select (objectives, threats, conditions, loadout, difficulty, Deploy). **Holdout** opens its own loadout screen with a Yard / Ship choice (each keeps its own best score), then starts endless waves with a boss every fifth one. Esc or pad B goes back.
- Clearing an operation unlocks the next one. Saves from before Act IV that had already reached Saltline Zero keep it unlocked.
- Operations 10–12 play on the ship. Deploy loads the other area behind the loading screen; if that fails, the game returns to the title with a message.
- A gun unlocks when the number of cleared operations reaches its `unlock` value:

  | Operations cleared | Guns unlocked |
  |---|---|
  | 1 | VX-7, Skiff MP |
  | 2 | Breaker-12 |
  | 3 | LR-3 |
  | 4 | Harbor .44, SR-6 |
  | 5 | TR-3 |
  | 6 | B-90 |

- The director calls into the campaign at these points:

  | Director step | Calls |
  |---|---|
  | Run reset (`Q`) | `SLOperations.beforeReset` (relay subset, weather, radio) and `SLArsenal.equip` |
  | `h` | `applyTuning` (waves, patrol, enemy HP/damage) |
  | Every frame | `SLOperations.update` (thunder, time limit) |
  | Debrief (`P`) | `SLCampaign.complete` |
  | Menu actions | `nextop`, `totitle` |

### Add an operation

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

### Task types

Tasks run in order. The op finishes when the last task is done and any freed hostage is aboard.

| Type | Spec |
|---|---|
| `relays` | `{type: "relays", ids: ["relay_a", ...]}` |
| `fuel` | `{type: "fuel", cans: [[x, z], ...]}`: carry each can (sidearm only, slower) and pour it at the boat |
| `hostage` | `{type: "hostage", pos: [x, z], rot, name, where, freed}`: free them, then they follow you; enemies with line of sight and explosions hurt them |
| `uplink` | `{type: "uplink", pos: [x, z], radius, seconds, waveEvery, mast, label, short, reachText, holdText, barText, pausedText, radio}`: hold the zone |
| `charges` | `{type: "charges", targets: [[x, z, rot], ...], fuse}` |
| `boss` | `{type: "boss", kind: "mastiff" | "albatross", pos: [x, z], yaw}` |
| `elim` | `{type: "elim", pos: [x, z], radius, enemies: {hound, gull}, label, reveal, enterMsg, radio}`: a group guards the area; kill them all. Markers show each one after `reveal` seconds in the area or when two are left |
| `hunt` | `{type: "hunt", targets: [[x, z], ...], name, hpMul, ping, roam, escorts: ["hound"], radio}`: armored hounds with a red crest; far markers show the last ping (every `ping` s), near ones track live |
| `nests` | `{type: "nests", sites: [[x, z, rot], ...], hp, every, maxOut, wake, radio}`: kennel docks print a Hound every `every` s while the player is within `wake` m; shoot or blow them up |
| `defuse` | `{type: "defuse", bombs: [[x, z, rot, seconds], ...], hold, label, failText, radio}`: each charge has its own timer; one reaching zero fails the op |
| `recon` | `{type: "recon", targets: [[x, z, rot], ...], time, range, unit, radio}`: aim down sights at each mast top with line of sight for `time` s; then a strike destroys them |
| `payload` | `{type: "payload", from: [x, z], to: [x, z], speed, hp, radius, label, radio, doneLine, failText}`: the Mule follows the nav path while the player is within `radius` m and no hostile is within 6 m; enemy fire and explosions damage it; hold F beside it to repair below 70% |

## Controls

Keyboard: Q/E lean, F interact (hold), X or Tab swap, V or middle mouse melee, G frag (hold to cook), H smoke. Pad: D-pad left/right lean, X reload / hold to interact, Y or D-pad up swap, B crouch, RB or right stick click melee, LB frag (hold to cook), D-pad down smoke. Touch: ◂ ▸ lean, CROUCH crouches, MELEE strikes, USE interacts, FRAG (hold to cook) and SMOKE throw; the badge shows how many are left.

Grenades (`SPEC` in `29-throwables.js`): two frags and two smokes per op; an ammo pickup gives one back (frag first). Frag: 3 s fuse that starts when you press, so holding cooks it and holding past 3 s sets it off in your hand; 200 damage at the centre falling off to 0 at 7 m, needs line of sight, hurts you at half strength, sets off barrels. Smoke: pops 1.2 s after the throw, grows to a 4.4 m cloud for 12 s; enemies cannot see through or out of it (`SLThrow.blocks` in the perception check of `13-enemies.js`). The gun lowers while you throw, so you cannot fire, aim, sprint, reload or melee until it comes back.

Enemy variants (`SPEC` in `30-variants.js`). They reuse the Gull and Hound pools and AI; `SLVariants.assign` turns every Nth spawn of the base type into a variant, from `mods.variants` in an op (`{ shield: 3 }` = every third Hound) or from `HOLDOUT` by wave.
- **Shield Hound** (Dockworker, Kennel Master, Black Water, Passenger, Sink the Signal, Saltline Zero; Holdout from wave 3): a plate on the turret blocks bullets and melee from the front (about 60° each side of where the turret points); hits from behind do ×1.6. The plate has 60% of a Hound's HP (102 on Hard, 4 B-90 hits) and breaks off; after that it is a plain Hound. Explosions and the takedown from behind ignore the shield.
- **Sniper drone** (Storm Surge, Iron Gulls, Quiet Boarding, Saltline Zero; Holdout from wave 4): holds 30 m out and high, never fires bolts. When it sees you it shows a red laser for 1.35 s that tracks you with a lag, freezes and flickers for 0.3 s, then fires one 34-damage shot along it (42 on Hard). Breaking line of sight or smoke cancels it; moving during the freeze dodges it. 36 HP.
- **Mine-layer** (Last Light, Blackout, Black Water, Sink the Signal; Holdout from wave 5): Hound with a mine rack, drops a mine every 5 m it walks (4 per layer, 10 on the map). Mines arm after 1.2 s, beep for 0.55 s when you come within 2.2 m, then blow (4.5 m radius). Shoot one, or let a blast within 2.6 m chain it. 120 HP.

Melee (`MELEE` in `12-weapons.js`, hit test `combat.playerMelee`): rifle-butt strike, 75 damage, 2.3 m reach in a cone, 0.75 s cooldown, blocks fire and aim while it plays. An unaware Hound (not engaging) struck from behind dies in one hit. Bosses take normal melee damage. Settings › Touch aim / Touch peek / Touch crouch choose Hold or Tap to toggle. Settings › Touch buttons › Edit layout moves and resizes every button (presets: Default, Left-handed, Claw; saved per orientation); drag the editor panel by its title or minimize it to reach buttons under it. The move stick is in the editor too: Floating (appears where your thumb lands in the left zone) or Fixed (always shown at the spot you drag it to, with its own size and opacity). Controls live in Settings › Controls; there is no separate Controls button.

Reload: an empty gun reloads by itself; tapping fire during a reload cancels it and shoots when rounds are left.

Stealth (`SPEC` in `32-stealth.js`): most ops start with the machines unaware. Loud shots, explosions, a machine that reports you, or a body found raise the alarm and call in more machines. Suppressed guns, crouching, smoke and takedowns from behind keep it quiet.

Graphics: the governor aims at the screen's refresh rate and lowers the render resolution first (down to 65%), then settles for 60 FPS, then drops the preset. Texture size is fixed at start, so Settings offers a restart after a preset change that needs other textures. Settings › Performance overlay shows FPS, refresh rate and resolution.

Mobile: the first tap enters fullscreen and locks landscape (Android Chrome; toggle in Settings). **Install app** on the title starts it fullscreen every time. Turning the phone upright pauses the game. iPhone Safari has no fullscreen API for pages: use Share › Add to Home Screen, which launches it fullscreen via `manifest.webmanifest`. Icons are rendered by `node tools/icons.js`.

### Add a gun

Append an entry to `GUNS` in `19-arsenal.js`. Use `def` to override the base rifle or pistol stats. It supports `pellets`, `falloff`, `burst`, `burstGap`, `auto`, `rpm`, `damage`, `magSize`, `reserve`, `spread` and `zoom` (a magnifying scope: `zoom: 3` shows the target 3× larger than from the hip).

For a new model, add a builder to `SLGunModels` that returns `{B: buckets, muzzle}`. Keep every part below the sight line (rifle y 0.069, pistol y 0.0165) so ADS stays clear. A gun with `zoom` hides its model behind the scope picture; return `ownSight: true` from its builder to drop the glowing dot.
