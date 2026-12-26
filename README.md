# Saltline

A first-person shooter that runs in your browser. No download and no account.

**[Play it at saltline.mursal.dev](https://saltline.mursal.dev)**

![The container yard at dawn](docs/screenshots/yard.jpg)

Saltline Terminal's security AI has locked down the port and turned its machines on the night crew. You are sent in alone to cut its signal and get the survivors out. When it escapes to a cargo ship, you go after it.

## What's in it

- **Campaign:** 13 operations in four acts, first in the port and then on the ship. You cut relays, rescue people, defuse charges, escort cargo and fight two bosses.
- **Two places to fight in:** a container yard, and a cargo ship at sea with cabins, stairs and a bridge you can walk through.
- **Holdout:** endless waves on the yard or the ship, with a boss every fifth wave and a best score for each.
- **10 guns:** seven primaries and three sidearms, including two rifles with magnifying scopes. You unlock them by clearing operations.
- **Stealth, if you want it:** most operations start with the machines unaware of you. Crouch, use a suppressed gun and strike from behind to keep it that way.
- **Three difficulty levels:** Standard, Hard and Brutal.

| | |
|---|---|
| ![Between the containers on the cargo ship](docs/screenshots/ship.jpg) | ![The Mastiff, a boss, in the container yard](docs/screenshots/boss.jpg) |

## Controls

The game works with a keyboard and mouse, a controller, or a touchscreen.

| Action | Keyboard and mouse | Controller |
|---|---|---|
| Move / look | `W` `A` `S` `D` / mouse | Left stick / right stick |
| Fire / aim | Left button / right button | `RT` / `LT` |
| Reload | `R` | `X` |
| Interact | Hold `F` | Hold `X` at an objective |
| Swap weapon | `X`, wheel, or `1` `2` | `Y` or D-pad up |
| Lean | `Q` / `E` | D-pad left / right |
| Jump | `Space` | `A` |
| Sprint | `Shift` | Click the left stick |
| Crouch | `C` or `Ctrl` | `B` |
| Melee | `V` | `RB` |
| Frag grenade | Hold `G`, release to throw | Hold `LB`, release to throw |
| Smoke grenade | `H` | D-pad down |
| Pause | `Esc` or `P` | `Start` |

Holding a frag grenade burns its fuse. Let go before three seconds are up.

## Graphics quality

The game starts on Low, the fastest setting. If your device can do more, choose a higher quality in Settings.

## Playing on a phone

Hold the phone sideways. On Android, choose **Install app** on the title screen to play in full screen. On an iPhone, open the page in Safari and use Share › Add to Home Screen.

You can move and resize every button in Settings › Touch buttons › Edit layout.

## Run it yourself

You don't need to build anything. Clone the repository and open `index.html` in a browser.

```
git clone https://github.com/mursel05/saltline.git
```

To run the tests or make a single-file version, you need Node.js 20 or newer, and Edge (Windows) or Chrome (other systems):

```
npm install
npm test
npm run build
```

`npm run build` writes the whole game to `dist/Saltline.html`.

## How it's made

Saltline is written in plain JavaScript with [Three.js](https://threejs.org). The models, textures, music and sound effects are all generated in code when the game starts, so the repository has no 3D model, texture or audio files.

Technical notes for working on the code are in [CLAUDE.md](CLAUDE.md).
