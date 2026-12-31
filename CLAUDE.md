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
| `node tools/frame-time.js <area> [area...] [--q=low] [--climb]` | Frame time of the named areas (`yard`, `ship`, `island`) on the real graphics chip, in a visible window with the screen's frame limit off. `--climb` shows the fallen container |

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
| `?walk=island` | Deploying starts a walk on Fulmar Island: no tasks, no enemies, nothing saved or logged. An unknown area name is ignored. |
| `?walk=island&fight=rifleman:3,mechanic:1,foreman:1` | The walk with a fight: those robots (at most eight) arrive about 25 m away with a way to the player, and again 3 s after the last one is down. An order without a valid robot gives the plain walk. Nothing is saved or logged |
| `?walk=island&climb=1` | The same, with the fallen container that leads up to the headland |

`window.__G` is the game context: `game` (the director: `start({skipIntro, mode})`, `debugCut()`, `run`), `weapon`, `level`, `player`, `enemies`, `render`.

## Where things live

Compass: −z is north, +x is east. The ship's bow points east.

| File | What it holds | Key symbols |
|---|---|---|
| `css/ui.css` | All menu and HUD styles; campaign styles at the end | `.sl-*` |
| `00-low-look.js` | The short shader pieces of the Low preset, and the flat light of each room on Low | `SLLowLook.pick(low, full)`, `lightRoom` |
| `00-render.js` | Renderer, post-processing, sky, exposure, thunder flash, switching between the Low look and the full one | `render.exposure`, `render.sun`, `render.post.saturation`, `prepareLook`, `changeLook`, `followShadow` |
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
| `20-operations.js` | 18 operations (area, tasks, weather, enemy mix, par, time limit), extra relay sites D–H in the yard and 1–3 on the ship, top HUD container | `SLOperations.OPS`, `RELAYS`, `tasksOf`, `hudTop` |
| `21-campaign.js` | Progress (localStorage `saltline.campaign.v1`) and its migration, unlocks, home screen, operation select, loadout, debrief | `SLCampaign` |
| `22-missions.js` | Task runner and the original task types: relays, fuel, hostage, uplink/defend, charges, boss, escape | `SLMissions` |
| `23-bosses.js` | Mastiff (heavy walker) and Albatross (shielded gunship) bosses. `register(kind, make)` adds one. A boss with `hitParts()`, a list of `{part, center, radius, open}`, is hit only there: closed parts give a spark and no damage, for every weapon (`enemies.nearestPart`) | `SLBosses` |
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
| `39-briefing.js` | Map on the op card for all three areas: the yard from the level boxes, the ship from `SLShip.outline()`, the island from `SLFulmar.outline()`, pins numbered like the objectives | `SLBriefing` |
| `40-cues.js` | Boss music loop, a cue for the next objective, hostage voices (all synthesised) | `SLCues` |
| `41-weld.js` | Merges identical vertices after static geometry, enemies and the skyline are built | `SLWeld` |
| `42-scope.js` | Magnifying scope: view angle, aim speed, scope picture, when the gun model hides | `SLScope` |
| `43-areas.js` | The three play areas and the swap between them: one is built at a time, the previous one is disposed. A failed build brings the previous area back | `SLAreas.ensure(id)`, `register`, `current`, `exit` |
| `44-ship-deck.js` | The Kittiwake: hull, containers, crane, rails, spawns, nav shape, sway. `SLShip.lean` adds degrees of starboard list to the camera only: the deck never moves during play, and turning sway off removes the lean too. The `escape` task sets it and resets it to 0 when it ends for any reason; after a death the director eases it out | `SLShip`, `SPOTS`, `outline`, `lean` |
| `45-ship-interior.js` | Crew block of the ship: rooms, doors, stairs, bridge | `SLShipInterior.build` |
| `46-frame-cost.js` | Depth-only first pass, so hidden surfaces are not shaded (desktop only), and the warm-up that draws everything once behind the loading screen so no shader compiles during play. It also searches one long path, because the first search of an area is slow | `SLDepthFirst`, `SLWarmup` |
| `47-island.js` | The island east of the ship: outline, fade, size and signal light. It hangs in the scene, not in the level, so an area swap or a sinking ship does not move it. Every run, quit and area swap resets it | `SLIsland.begin(mode)`, `set(0..1)`, `signal(on)`, `lampAt()` |
| `48-scenes.js` | Short camera scenes between the exit and the results (game state `scene`): player, skipping, staging a scene's set behind the loading screen before the operation (`stage`, `unstage`), `departure` (the boat leaves the quay) and `sinking` (the ship goes down, the island signals). A scene can be skipped at any moment, so `end` has to restore everything `frame` moves: `sinking` puts back the ship, the barrels and the sea outline | `SLScenes.register`, `play`, `stop` |
| `49-fulmar-shape.js` | Fulmar Island's outline and layout numbers, without any three.js objects. Collision, visible ground, sea foam, rain and the map all read them, so change sizes here | `SLFulmar`: `reach`, `ISLE`, `BLOCKS`, `HEADLAND`, `runs`, `shape`, `outline` |
| `50-fulmar-land.js` | Island ground, shore, cliffs, guards, stairs and the fallen container | `SLFulmarLand.build`, `container` (shown with `level.climb.set(on)`) |
| `51-fulmar-works.js` | Jetty, village, range, generator house, hall, works yard, mast, lamps | `SLFulmarWorks.build` |
| `52-fulmar.js` | Puts the island level together (spawns, zones, cover, camera path) and registers the area | `SLAreas.register("island", ...)` |
| `53-special-fire.js` | Registry for guns that do not fire bullets: a gun with `def.fire` hands its shot to the fire registered under that name, which hurts enemies with `combat.hitEnemy`. `fly` moves a projectile and reports the walls, enemies, mines and sea in its path | `SLSpecialFire`, `fly` |
| `54-harpoon.js` | HP-1 Gaff bolts: flight, piercing, sticking, falling and picking them up | `SLHarpoon.bolts`, `SPEC` |
| `55-launcher.js` | GL-4 Depth Charge grenades: flight, one bounce, fuse and blast (through `SLThrow.blast`). A direct hit on a boss costs it the full damage | `SLLauncher.grenades`, `SPEC` |
| `56-arc-coil.js` | AC-2 Livewire beam: target, jumps to nearby enemies, the contact time that stuns, arc meshes, hum and coil glow | `SLArcCoil.SPEC` |
| `57-squad.js` | Which cover each gunner of a squad takes: `pick` gives a firing point in range, `flank` one off to the side of the others, `leave` gives it up | `SLSquad.create` |
| `58-stevedore-model.js` | The Stevedore bodies, one per role, with their poses and hit zones | `SLStevedoreModel.build` |
| `59-stevedores.js` | Stevedores, the third enemy type: numbers per role (in `enemies.TUNE.stevedore`; times and distances in its `SPEC`), who comes as what, and how they act. All roles share sensing, walking, pose, hits and death; `BRAINS` holds what a role does in a fight (the Rifleman takes cover through `SLSquad`, fires in turns with never more than three guns at once, falls back when left in the open, flanks a player who stays put, and punches once an arm breaks; a broken limb emits `enemy:part`; the Mechanic stays behind the others and repairs a fallen one; the Foreman walks at the player without cover, plants its feet to fire: once it has warned it always fires the burst where it faces, turning slowly, and only a stun stops it; takes 30% damage from the front (a harpoon goes through) and three times on the battery on its back, and loses no limbs: `enemy:armor` and `enemy:battery` are its hit feedback). A robot other than a Foreman that was not killed by a head hit or a blast lies for 15 s as `enemy.fallen` and can be repaired once (`enemy:repair`, `enemy:repaired`); it is not a wreck until then, and a full pool gives up the oldest one. All Stevedores together search for at most one path per tick. `muster` places the robots of a walk fight. A role's `escortMul` multiplies what it takes from a hostage or the Mule (Foreman 2; a Mechanic has no gun and takes nothing). The body is `58-stevedore-model.js`: the Foreman's battery strips have their own material in the last geometry group, so they stay orange whatever colour the face shows. Kills are logged and announced by role, and the radio names each role the first time one sees the player (`Vu.robots`). `enemies.kinds` says which types walk | `SLStevedores`, `assignRole`, `flanker`, `muster` |
| `60-level-cells.js` | On Low, skips the parts of the level outside the view: sorts each merged mesh by 8 m cells and draws only the visible ranges | `SLLevelCells` |
| `61-walker.js` | How a hostage walks: a clear straight line or else a nav path, a body that walls stop, stairs, and what it does when stuck | `SLWalker.create(n, pos)`: `aim`, `step`, `rest`, `lost` |
| `62-heron-model.js` | The Heron's body: rails, legs, neck, doors, core, container. `pose` sets several values at once; the arm lifts itself over buildings | `SLHeronModel.build`, `CONTAINER` |
| `63-heron.js` | The Heron, the boss of Last Signal and of Holdout on the island: rail walk, sweep, container throw, robots it calls, its joints and core, and its end: it goes out of control, tears a container loose that wedges against the cliff (`level.climb`) and stays as a wreck. In Holdout the wreck is gone when the next boss comes. The numbers are in `SPEC`, those of the end in `SPEC.last` | `SLHeron`, `SLBosses.register("heron", ...)` |
| `64-ending.js` | The last scene of the campaign: explosions all over the island, which then sinks behind the boat (`BLASTS`, `SINK`), and the quay with the four rescued people, built only for Last Signal and freed after it. The level, the barrels and the bosses move down together, and `end` puts them back | `SLEnding`, `SLScenes.register("last-signal", ...)` |
| `65-floors.js` | Floors above the ground and the stairs between them: which floor a point is on, the way from floor to floor, and `rider`, which moves a body along a stair | `SLFloors.create`, `route`, `rider` |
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

- **Areas:** only one area exists at a time. `SLAreas.ensure(id)` disposes the current one and builds the one asked for behind the loading screen. If the build fails, the previous area comes back and the menu shows a message. Read `n.level` when you need it and don't keep a copy, because it is replaced on every swap.
- **Area shapes:** what an area gives `register` as `shape` sets the nav grid, the bounds, the ground (`landHeight`, the height of the land at a point, when it is not flat) and the sea (`seaY`). The island also sets `isle`, the ellipse that the sea foam and the rain are cut to (`reach` in `49-fulmar-shape.js`, repeated as `wReach` in `05-water-weather.js`), and `pathLimit`, how many cells a path search may visit before it gives up: its grid is larger than the 9,000 default allows. With `walkFrom` (a point), ground that no path from there reaches counts as blocked, so an enemy heads for the nearest place it can reach instead of searching the whole grid again and again. `gulls` is the rectangle Gulls fly in, if the default does not fit. `physics.addBox(min, max, {routeOnly: true})` adds a box that only path searches see: nothing collides with it (the Heron keeps robots off its rails that way).
- **Island level:** `n.level` has a few extras there: `climb.set(on)` (the fallen container), `mast.set(0..1)`, `core.on()` / `core.off()` and `power(on)`, which switches the lamps and the mast. Every run reset turns them back.
- **Floors and stairs:** a shape can name `floors` (`{y, rects, holes}`, lowest first) and `stairs` (`{floors: [low, high], room, line}`, where `line` is the route of the feet from the lower to the upper end and `room` the box around it). Only the ship does, in `levels()` of `45-ship-interior.js`; without them the nav works as it always did. Each floor has its own grid, and `isWalkable(x, z, y)`, `nearest(x, z, y)`, `clearLine`, `findPath` and `randomPoint` pick it by height. Leave the height out and you get the ground, so pass it for anything that can be upstairs. A roof or a container is not a floor. `nav.floor(pos)` gives the floor (0 is the ground) and `nav.stairAt(pos)` the stair and the distance `s` along it; it returns the same object every time, so don't keep it. Path points on a stair carry `stair` and `s`. If you move the stairs of the crew block, move the lines in `levels()` too.
- **Who climbs:** Hounds (all variants and prototypes) and hostages. On a stair they follow its line through `SLFloors.rider` and ignore the grid and the walls. Hounds go up in single file with a gap, wait at the end while others come the other way, and everyone on a stair moves in the same direction (`stairPace`): it changes only when nobody on it wants the present one any more, or when the player blocks the first and that one wants to go back. Whoever is carried the wrong way leaves at the end and comes back, so any number of them sorts itself out. Hostages and Hounds do not block each other on a stair. Their numbers are in `ON_STAIRS` (`13-enemies.js`). Patrols and spawn points stay on the ground, and a Hound that loses the player upstairs walks back to its patrol. The Mastiff and the Stevedores stay on the ground. In Holdout, robots leave the field when the player stays on an upper floor and every one left is back on patrol without having seen them for 20 s (`leaveLostPlayer`): Gulls above the roof cannot see into the bridge and would hold the wave for ever. Nobody leaves while a part of them is in view of the player (`inView`). `enemies.alert(point, range)` takes the place of the noise, feet or eye: on the ship they search on the floor under it. The `ship-stairs` spec covers all of this. On the ship a robot that stands still, waits for a stair or is a wreck never pushes one that is walking (`apart`), because a door is only 1 m wide; and nobody standing can be shoved onto a flight or over the edge of a floor (`free`).
- **Shadows:** the sun's shadow covers a fixed rectangle in the yard and on the ship. An area registered with `followShadow: true` (the island) moves it with the camera, also on the title screen, in whole shadow-map pixels, so edges don't crawl. Above Low it is redrawn on the normal schedule, every second frame, and moving it forces no extra redraw. Low draws the map only when it is stale, so there the shadow area moves in steps of 6 m and each step draws it again. Anything that shows or hides level geometry during play emits `shadows:stale`.
- **Saves:** `localStorage`, under `saltline.campaign.v1`, `saltline.settings.v1`, `saltline.runs` and `saltline.holdout.best` (`.ship` for the ship, `.island` for the island). Old saves must keep working. The campaign save is at version 3. On load, `migrate` in `21-campaign.js` turns versions 1 and 2 into it: operations that were unlocked in the old order stay unlocked through the `open` list, cleared ones stay cleared, and best times go for the four operations whose content changed (`CHANGED_OPS`). `gunCredit` counts the removed operations (`CUT_OPS`) the player had cleared. If you remove, move or rebuild an operation, raise the version and extend `migrate`.
- **Variants:** `SLVariants.assign` turns every Nth spawn of the base type into a variant, from `mods.variants` in an operation (`{ shield: 3 }` is every third Hound) or from `HOLDOUT` by wave.
- **Graphics:** the governor aims at the screen's refresh rate. It lowers the resolution first (down to 65%), then settles for 60 FPS, then drops the preset. Texture size is fixed at start, so a preset change can need a restart. The game starts on Low until the player picks a preset (`quality` in `tL`, `14-hud.js`), and the governor never raises one. On Low the canvas is as small as the scene, at most one megapixel: weak chips need milliseconds to fill a bigger one, and it shows no more detail.
- **Low look:** on weak chips most of a frame goes into light, so Low has its own short shaders: the sun, one light from the sky, and in the first box of `interiorBoxes` a flat light plus four lamps taken from `shedLights` (`lightRoom`). It has no point lights, so gunfire and explosions light nothing, and no reflections, puddle mirrors, ambient occlusion or light shafts. The hemisphere light `sky-light` is only on in Low, and `NUM_HEMI_LIGHTS > 0` picks the short path in every shader, so put both versions of new shader code through `SLLowLook.pick(low, full)`. The shadow map is drawn once per area, and again when a barrel blows up or comes back or something emits `shadows:stale`. On the island it is also redrawn each time the camera has moved 6 m, because the shadow area moves with it there. It holds only the level, the backdrop and the barrels, so nothing that moves has a shadow on Low.
- **Switching presets:** Low and the other presets use different shaders, and both sets must be compiled and drawn once before play. A start on Medium or higher prepares Low as well (`prepareLook`), because the governor can drop to it in a fight. A start on Low prepares only Low; the first switch to a higher preset loads the rest behind the loading screen (`changeLook`).
- **Stun:** `enemies.stun(enemy, seconds)` returns false for bosses, dead or passive enemies and while immune (4 s after a stun ends). A stunned enemy (`enemy.stunned`) does not move, watch or shoot, drops its attack token and its warning eye, and does not store up the push of the hits it takes. The body and footstep checks in `32-stealth.js` do not look at `stunned`: a stunned enemy can still find a body, which starts the countdown to the alarm, and footsteps can send a Hound that was on patrol to investigate once it wakes. A countdown that was already running goes on too. Code that lets an enemy hurt something on its own has to check `stunned`.
- **Shaders:** every shader must exist before play starts, because compiling one mid-fight freezes the game. `SLWarmup` draws all objects plus a set of sample meshes behind the loading screen. If the `first-use` spec reports a late shader, add a matching sample to `samples()` in `46-frame-cost.js`. Compile shaders together before drawing with them (`compileFor` in `00-render.js`, `compileBakers` in `01-materials.js`): one at a time, a first visit takes over 30 seconds. Texture shaders write one output per pass, because Direct3D compiles shaders with several outputs a second time on first draw. Mark a texture set `rare` in `p_` if the yard and the ship don't use it; the `startup-shaders` spec checks this.
- **Passes:** a frame draws the scene several times (depth, world, gun, shadows, reflection). Positions are worked out once, at the start of `frame()`. The gun is drawn through `gunScene`, the same scene with its own set of lights: when both shared one set, Three.js checked about 100 materials again in every frame. Point lights run in a loop that skips the ones that do not reach a surface. A shader then holds the light code once instead of once per light, which makes a first visit load faster, but point lights cannot cast shadows. The number of lights is part of every shader, so give a new area four lamps like the others; otherwise a swap between areas compiles all shaders again.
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
| `area` (optional) | `"ship"` or `"island"`; the yard when left out |
| `premise`, `card`, `brief` | Briefing text |
| `par` | `[fastSeconds, okSeconds]` |
| `debrief` | Debrief title |
| `atmos` (optional) | `{rain, exposure, saturation, sun, thunder, tint}`. `tint` is `[r, g, b]`, multiplied over the finished picture; `[1, 1, 1]` when left out |
| `mods` (optional) | `{patrol, waveAdd, only: "gull"\|"hound"\|"stevedore", gullShare, mix, roles, maxAliveAdd, pursuitAdd, hpMul, dmgMul}`. `patrol` and `waveAdd` count `{gull, hound, stevedore}`; `mix` holds their shares in pursuit; `roles` is `{mechanic: 4, foreman: 8}`, every Nth Stevedore, at most one of each alive or waiting for repair. `variants`: see Variants; `variantMax: {sniper: 2}` limits how many of one live at once and `variantZone: {sniper: "range"}` holds them back until the player has come near that zone. `postDist` is the least distance between the player and a post at the start (22 m), and `postHidden: true` puts posts only where the player cannot see them |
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
| `hostage` | `{type: "hostage", pos: [x, z], rot, name, where, freed}`: free them, then they follow you; enemies with line of sight and explosions hurt them. With `shelter: {pos: [x, z], radius, inside: [x, z], text}` they walk to `inside` once they are within `radius` of `pos`, and nothing hurts them there. They walk about 2.4 m behind the player, so keep `radius` large enough. They take the stairs of the ship, but do not climb containers or crates: they wait below and then find a way round |
| `uplink` | `{type: "uplink", pos: [x, z], radius, seconds, waveEvery, mast, label, short, reachText, holdText, barText, pausedText, radio, loud, afterEscort}`: hold the zone. `loud: true` ends the quiet part when the hold starts, without an alarm. With `afterEscort`, the hold does not start, sends no waves and shows that text while a freed hostage is still walking to the exit. `waveSides: [[x, z], ...]` are the places the waves come to in turn. `awaitShelter` (a text) does the same until they are sheltered, `releases: true` lets them follow again after the hold, and `calm` is how many seconds no waves or pursuit come then, or until they are aboard |
| `charges` | `{type: "charges", targets: [[x, z, rot], ...], fuse}`. With `arm: true` there are no generators, no fuse and no explosion: the task ends when every charge is planted, and the charges stay in view. `unit` is where they go in the texts (`"hull"`) |
| `boss` | `{type: "boss", kind: "mastiff" \| "albatross" \| "heron", pos: [x, z], yaw, wake}`. With `wake`, the Mastiff stands still until the player is within that many metres or shoots it |
| `escape` | `{type: "escape", pos: [x, z], seconds, lean, failText, radio, litRadio}`: hold at the detonator to light the fuses, then reach the exit before the countdown ends. Harmless explosions follow the player and the view leans up to `lean` degrees. `litRadio` replaces any queued radio line when the fuses are lit. An operation that ends with this task does not get the generic `radio.all` line about the quay ladder, because the player is already at the exit. A `radio.all` of its own still plays. `y` is the height of the place, `hold` the seconds to hold, `prop: "console"` uses the console of the control house instead of the detonator, `texts: {goal, hold, lit, bar}` replaces the words, `blasts: {at: [[x, z], ...]}` fixes where explosions happen, and `lines` is what the Harbormaster says: `{at, text}` that far into the hold, `{after, text}` seconds after it. `lean` works on the ship only |
| `elim` | `{type: "elim", pos: [x, z], radius, enemies: {hound, gull, stevedore}, label, reveal, enterMsg, radio, stand, watch, quiet, approach}`: a group guards the area; kill them all (a robot counts once it can no longer be repaired, at once if no Mechanic is alive). Markers show each one after `reveal` seconds in the area or when two are left. `stand: {yaw, stevedore: [[x, z], ...]}` gives fixed places and a direction to look, `watch: {gull: [[x, z], ...]}` adds others that do not count, `quiet: true` lets the operation start unnoticed (an `elim` as first task otherwise starts loud), and `approach` is how near the player gets before `enterMsg` |
| `hunt` | `{type: "hunt", targets: [[x, z], ...], name, hpMul, ping, roam, escorts: ["hound"], radio}`: armored hounds with a red crest; far markers show the last ping (every `ping` s), near ones track live. With `nextAfter` (seconds) the targets come out one after another. `goal` replaces the objective text, `watch: [{type, variant, pos}]` adds guards, and `firstLine`, `quietLine` (nobody heard it) and `allLine` replace the radio lines; `radio: ""` leaves the first one out |
| `nests` | `{type: "nests", sites: [[x, z, rot], ...], hp, every, maxOut, wake, blockPaths, radio}`: kennel docks print a Hound every `every` s while the player is within `wake` m; shoot or blow them up. With `blockPaths` (for narrow lanes) Hounds walk around a standing dock, and a wrecked one falls flat so everyone can walk over it. `kind: "stevedore"` prints Riflemen; `firstLine` is said after the first wreck |
| `defuse` | `{type: "defuse", bombs: [[x, z, rot, seconds], ...], hold, label, failText, radio}`: each charge has its own timer; one reaching zero fails the op |
| `recon` | `{type: "recon", targets: [[x, z, rot], ...], time, range, unit, radio}`: aim down sights at each mast top with line of sight for `time` s; then a strike destroys them |
| `payload` | `{type: "payload", from: [x, z], to: [x, z], speed, hp, radius, label, radio, doneLine, failText}`: the Mule follows the nav path while the player is within `radius` m and no hostile is within 6 m; enemy fire and explosions damage it; hold F beside it to repair below 70%. `via` are points it passes first, `core: [x, z]` uses the core of the level instead of placing one, `guards: [{type, role, pos, near}]` appear once it is that near, and `calm` stops waves and pursuit for that many seconds after it arrives |

## Add a gun

Append an entry to `GUNS` in `19-arsenal.js`. Use `def` to override the base rifle or pistol stats. It supports `pellets`, `falloff`, `burst`, `burstGap`, `auto`, `rpm`, `damage`, `magSize`, `reserve`, `spread` and `zoom` (a magnifying scope: `zoom: 3` shows the target 3× larger than from the hip). `fire` names a special fire in `SLSpecialFire` that replaces the bullets, `reloadTime` stretches the reload to that many seconds and pressing fire cannot cut it short, `charge: {cooldown, refill, delay}` turns the magazine into heat (no reload: it refills at `refill` a second once `delay` s have passed without a shot, and at 0 the gun is off for `cooldown` s and then full), and `carry: {max, box}` sets the most spare ammo and what an ammo box gives. `sound: false` leaves the shot silent while enemies still hear it, and `hitSparks` (0 to 1) thins the sparks a hit throws, for a gun that hits many times a second. A gun with `unlockAfter` (an operation id) instead of `unlock` opens when that operation is cleared, and stays out of the loadout while no such operation exists.

For a gun that does not fire bullets:

1. Add a file after `53-special-fire.js` that calls `SLSpecialFire.register(name, {init, fire, update, clear})`, and list it in `index.html` before `99-boot.js`.
2. `fire(shot)` gets `{id, gun, ads, origin, dir, muzzle, def}`. Pass `shot` on to `combat.hitEnemy` (or `SLThrow.blast`), so hits count for that gun even after a swap.
3. Move projectiles with `SLSpecialFire.fly`, and make `clear` remove everything and stop every sound: it runs on restart, quit and area swaps.
4. Give the gun `def.fire: name`, and add a spec and its name in `tools/test/groups.js`.

For a new model, add a builder to `SLGunModels` that returns `{B: buckets, muzzle}`. Keep every part below the sight line (rifle y 0.069, pistol y 0.0165) so ADS stays clear. A `B.tip` bucket becomes a mesh named `<id>-tip` that `SLArsenal.showTip` hides, for a gun whose loaded round shows. A gun with `zoom` hides its model behind the scope picture; return `ownSight: true` from its builder to drop the glowing dot.
