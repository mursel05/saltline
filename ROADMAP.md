# Saltline Roadmap

Single source of truth for what is done, what is broken, and what comes next. Update it at the end of every work session: move items, add findings, never delete history from **Done**.

Status legend: ✅ done and verified · 🟡 done, only partly verified · ❌ not started · 🐞 known bug

---

## 1. Snapshot (2026-12-07)

| Area | State |
|---|---|
| Codebase | 26 classic scripts in `js/game/`, single-file build via `node tools/build.js` |
| Campaign | 10 operations, 3 acts + finale, unlock by progress |
| Mission types | relays, fuel, hostage, hold zone, demolition, boss |
| Bosses | Mastiff (Op 5), Albatross (Op 10) |
| Guns | 9 (PAC-9, VX-7, Breaker-12, LR-3, TR-3, B-90, PAC-4, Skiff, Harbor .44) |
| Version control | ✅ git, private GitHub repo `mursel05/saltline` |
| Automated tests | ✅ `npm test`: 7 headless specs (ui, missions, bosses, failures, systems, regressions, mobile) + `npm test -- dist` |
| CI | ✅ GitHub Actions on every push / PR |
| Hosting | ✅ https://saltline.mursal.dev on Vercel, auto-deploy from `main`, Cloudflare CNAME (DNS only) |
| Human playtest | ❌ none since the mission/boss update |
| Mobile | 🟡 M7.1–7.5 built and tested in a simulated phone; needs a real-phone pass (7.6) |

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
- ✅ Dry Tanks ends with a 30 s boat defence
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

Open issues: none known.
---

## 4. Next steps

Work top to bottom. A milestone is finished only when every item's **Done when** is met and this file is updated.

### M1: Safety net ✅
| Step | Done when |
|---|---|
| ✅ 1.1 `git init`, `.gitignore` (`node_modules`, `dist/`), first commit, private GitHub repo `saltline` | Repo on GitHub, history starts here |
| ✅ 1.2 Move headless test scripts into `tools/test/` with a `package.json` (`playwright-core`) and one command `npm test` | `npm test` runs all ops + boss + UI checks and exits non-zero on failure |
| ✅ 1.3 GitHub Actions: run `npm test` and the build on every push | Green check on `main` |

### M2: Stabilize ✅
Every fix is covered by `tools/test/specs/07-regressions.js`. The hostage test was confirmed to fail on the old code.

| Step | Done when |
|---|---|
| ✅ 2.1 Fix 🐞1: `explode` skips the source boss and its summons when `src === "boss"` | Test: Mastiff HP unchanged after its own mortar volley |
| ✅ 2.2 Fix 🐞2: no damage in intro | Test: damage during intro is ignored |
| ✅ 2.3 Fix 🐞3: hostage samples ground height and refuses trail points the player reached by climbing; waits instead | Hostage never ends up on or inside a container in test |
| ✅ 2.4 Fix 🐞4: touch lean buttons | Mobile viewport screenshot shows them; tap sets `lean` |
| ✅ 2.5 Fix 🐞5, 🐞6, 🐞8, verify 🐞7 | Legend correct, dead CSS removed, op-specific fail text, bolt damage measured |

### M3: Playtest and balance (needs Mursal)
| Step | Done when |
|---|---|
| 3.1 Mursal plays Ops 1–10 on Hard and notes: too easy / too hard / boring / confusing per op | Notes added under §6 |
| 3.2 Tune from notes: boss HP, damage, wave sizes, hostage damage, fuel carry speed | Each change listed in §6 with reason |
| 3.3 Pad + phone test | Lean, interact, menus work on real devices |

### M4: Depth (more strategy and action)
Pick after M3, based on what playtesting shows is missing.

| Idea | Why |
|---|---|
| Throwables: frag + smoke grenade (2 each, refill from pickups) | Answers to groups, cover for hostage escort |
| Deployable equipment slot: auto-turret or cover barrier | Real choice in loadout, helps defence tasks |
| New enemies: sniper drone (laser telegraph), shield hound (front-immune), mine-layer | Forces flanking, uses lean |
| Optional objectives per op (no damage to hostage, under par, no alarms) → stars | Replay value, tied to unlocks |
| Between-op upgrades bought with stars (armor, faster interact, bigger mags) | Long-term progression |
| Holdout boss every 5 waves | Makes holdout use the new systems |
| Stealth opener: patrols unaware until alarm | Strategic approach choice |

### M5: Content and polish
| Idea | Why |
|---|---|
| Second map area (ship deck or warehouse interior) | Variety; ops no longer all on one yard |
| Boss music layer, hostage voice barks, objective stingers | Feedback and atmosphere |
| Mission intro briefing card with map pins | Clearer goals before deploy |
| Performance pass on low-end GPUs | Stable frame rate in boss fights |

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

### M7: Mobile 🟡 (7.1–7.5 built; 7.3, 7.5, 7.6 need a real phone)

Built in `js/game/25-mobile.js`, covered by `tools/test/specs/08-mobile.js`. The move stick stays floating (it appears where the thumb lands); Left-handed moves its zone to the right half.

| Step | Done when |
|---|---|
| ✅ 7.1 Custom button layout: "Edit touch layout" in Settings. Drag fire, aim, reload, swap, jump, use, lean ◂ ▸ and pause. Per-button size and opacity. Snap to a grid, keep buttons inside the safe area, Reset to default | Layout saved in localStorage per orientation and restored after reload; mobile-viewport test drags a button, reloads, and finds it at the saved position |
| ✅ 7.2 Layout presets: Default, Left-handed (mirrored), Claw (4-finger) | Picking a preset moves every button; test checks one position per preset |
| 🟡 7.3 Fullscreen on mobile: show the Settings row on touch devices and request fullscreen on the first Deploy tap (Android Chrome); leaving fullscreen during play pauses the game. Verified with a stubbed API; real phone pending | Galaxy S25 Ultra enters fullscreen on Deploy, no browser bars during play |
| ✅ 7.4 Landscape: `screen.orientation.lock("landscape")` while fullscreen; "Rotate your phone" overlay in portrait that pauses the game | Rotating to portrait pauses and shows the overlay; back to landscape resumes |
| 🟡 7.5 iOS / installable app: `manifest.webmanifest` (`display: "fullscreen"`, `orientation: "landscape"`, icons 192/512), `apple-mobile-web-app-capable`, status-bar style, apple-touch-icon; `tools/site.js` copies them and checks the icon files. Real iPhone / Android install pending | Added to Home Screen on iPhone it opens fullscreen in landscape; Android shows "Install app" |
| 7.6 Real-device pass: safe-area insets (notch / punch-hole), button hit sizes, no accidental zoom or text selection, frame rate | Notes in §6 from a play session on the S25 Ultra |

**Next:** Mursal tests on the S25 Ultra (part of M3.3), then fixes from those notes.

## 5. Working rules
- One step at a time from §4; no side features without adding them here first.
- Every change: run `npm test` (after M1.2), rebuild `dist/`, update this file.
- Bugs found while working go into §3 immediately, then get scheduled.

## 6. Playtest notes and balance log
**2026-12-07, Mursal, Galaxy S25 Ultra (mobile build)**
- Editor panel covered buttons so they could not be moved → 🐞9, fixed
- Wants to choose hold vs tap for peek and aim → 🐞10, fixed (crouch too)
- No crouch button on mobile → 🐞11, fixed
