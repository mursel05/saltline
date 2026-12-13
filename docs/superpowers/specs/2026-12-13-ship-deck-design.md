# Ship deck: second map area

Status: layout approved by Mursal on 2026-12-13 on the condition that you can go inside the ship. The interior below answers that condition.

## Why

All ten operations and Holdout use the same yard. A second area gives the campaign a new place to learn, tighter fights than the yard, and a real indoor space.

## Goals

- A cargo ship, MV Kittiwake, at sea at night: open deck, container lanes, and a crew block you can walk into and climb through.
- Three new operations on it, and a Yard / Ship choice in Holdout.
- Runs at least as well as the yard on the same device.

## Not included

- New enemies or a new boss. The Mastiff is the boss on the foredeck.
- A cargo hold or engine room below the deck. Ground enemies only find paths at floor height, so a lower level would need new navigation.
- Moving gameplay geometry. The ship does not roll; only the horizon sways.

## The place

Compass as in the yard: −z north, +x east. The bow points east. Deck height is y 0, the same as the yard's ground, because ground enemies walk only there.

| # | Area | Position (m) | Role |
|---|---|---|---|
| 1 | Stern | x −41..−31 | Start. Winches, bollards, funnel, lifeboat |
| 2 | Crew block | x −31..−19, z ±10 | The interior, three floors |
| 3 | Bridge wings | x −30..−19, full width, y 5.8 | Highest point. Long view over the lanes, drones hunt you there |
| 4 | Container lanes | blocks around x −9.6 and 7 | Four lanes, 3–4 m wide, stacks 1–3 high |
| 5 | Crossing bridge | x −2.4..−0.4, y 2.8 | Walkway over the gap between the blocks |
| 6 | Foredeck | x 14..32 | Boss arena, two low hatches as cover |
| 7 | Bow ladder | near x 38 | Extraction |

Half width: 13 m, narrowing to 11.5 m at the stern and tapering from x 20 to the bow.

## The interior

```
            x −31 (stern side)          x −19 (lanes side)
 z −10   ┌───────────────────┬───────────────────┐
         │  Mess             D  Galley           D → port walkway
         │                   │                   │
 z −1.6  ├───────D───────────┴─────────D─────────┤
 stern ← D        Corridor, 3.2 m wide           D → lanes
 z +1.6  ├───────D───────────┬─────────D─────────┤
         │  Cabins           D  Control room     D → starboard walkway
         │                   │  stairs up        │
 z +10   └───────────────────┴───────────────────┘
```

**Ground floor (enemies and player):** four rooms around the corridor. Every room has at least two doors, so there is always a way around and nothing can be trapped. Doors are at least 1.8 m wide and have no moving leaves.

- Mess: tables and benches, low cover.
- Galley: steel counters, waist-high cover down the middle.
- Cabins: bunks and lockers, short sight lines.
- Control room: switchboards, the main mission spot indoors, and the stairs up.

**First floor, y 2.9 (player and drones):** radio room and captain's cabin off a short landing. Pickups and a mission spot.

**Bridge, y 5.8 (player and drones):** wheelhouse with windows on three sides, doors to both wings, outside stairs down to the deck on each side. Two ways up and down, so it is a strong position but not a safe one.

The renderer, rain and sound each use one indoor box (`level.interiorBoxes[0]`). The whole crew block is that one box, so indoor light, dry floors and indoor echo work without changes. Rain must stop at the open bridge wings' edge, not inside the wheelhouse.

## Look and feel

- Storm at night through the existing `atmos` settings. Warm light indoors, cold light outside.
- The horizon sways slightly. A setting turns it off.
- Solid rails all round. Falling into the water is not possible by walking.

## Operations: Act IV

They come after Op 9 and before the finale. Saves that already unlocked or cleared the finale keep it.

1. **Board quietly.** Stealth start at the stern, cut three relays: control room, lanes, bridge.
2. **Bring someone home.** Free a hostage in the cabins and escort them through the lanes to the bow ladder.
3. **Sink the signal.** Plant charges in the control room and on the crane, then fight the Mastiff on the foredeck.

## Approaches considered

| | Trade-off |
|---|---|
| **Swap the yard for the ship in place, behind a loading screen (picked)** | Needs careful cleanup of the old area. Keeps full screen on phones and holds one area in memory |
| Reload the page into the ship | Simplest cleanup, but a reload drops full screen on Android and replays the boot |
| Load both areas at start | Instant switch, but roughly doubles the load time and memory on phones |

## Constraints

- At most 450k triangles; the mock-up was 211k, the yard is 825k.
- Both areas return the same interface as `Pg(n)` in `03-level.js`. `16-director.js`, `20-operations.js` and `39-briefing.js` keep their own references to the level and must read the current one.
- The yard's sea has a hole and foam shaped like the quay. The ship needs a sea without them.
- Boss positions in Holdout and the briefing map's outline come from the active area.
- After ten swaps, GPU memory counts must be back where they started.

## Done when

- Swapping yard → ship → yard works from the menu on PC and at phone size, with no errors and no growth in geometry or texture counts.
- A test walks a ground enemy from the stern into each of the four rooms and out to the lanes.
- The player can walk from the deck to the bridge by the inside stairs and by both outside stairs.
- The three operations and Holdout on the ship can be finished in the headless tests.
- The full existing suite still passes.
- Mursal has played it on the phone.

## Build order

1. Area swap with an empty deck (highest risk)
2. Deck, interior, sea
3. Operations and the briefing map
4. Holdout choice
5. Phone performance

## Left to the builder

Props, room dressing, exact cover positions, enemy counts, radio lines and operation names.
