# Operation 18, pictures

Taken on the real graphics chip at 1280x720 with the fight held in place, so times and health in them mean nothing. `low` and `medium` show the same moments. This branch is only for looking at and is never merged.

What looks wrong:

1. The thrown container had no floor and could be looked through from below. Fixed on `island-missions`; these pictures show it after the fix.
2. On impact (11, 12) the container is gone at once and leaves round red boulders, up to a quarter of the screen near the player. They look like rock, not sheet metal.
3. The console's three screens stay bright red after the shutdown (33, 34), while mast and lamps are dark.
4. The Heron vanishes without a wreck 4 s after its death (27).
5. Standing about 9 m away, the arm is mostly above the picture while it swings back (03), so the warning is the horn alone.
6. None of the explosions of the escape are in view when running to the boat (37 to 40): they are behind the player.
7. On Low the hall's walls are nearly black against the sky (01, 02).

## changed-*: the pictures after the seven changes

- 01 to 05: the mark on the ground for the swing, from 9 m, from the edge of the reach and from outside
- 06 to 09, 11, 12: plates instead of boulders where a container lands
- 10, 11: crouched behind the crate at (40, -7), which now stops the throw
- 13 to 15: the console before and after the shutdown
- 16 to 20: places on the way to the boat, 0.1 s after an explosion. In 18 it is in view. The camera jumps between these places, so the others show less than a real run
- 21: a marker that would lie on the objective now stands below it

## The Heron's end as an accident, and its wreck

- `accident-yard-01` to `13`: the end seen from the yard, `accident-cliff-01` to `13`: from near the cliff.
- `wreck-near`, `wreck-under`, `wreck-yard`, `wreck-cliff`, `wreck-from-the-container`: the wreck from the ground. `wreck-headland`, `wreck-control-house`: from the headland.
- `ending-first-shot`, `ending-first-shot-later`: the first shot from the boat. The director clears the field before the scene, so the wreck is gone there; the hall covers all but a few pixels of its place.
