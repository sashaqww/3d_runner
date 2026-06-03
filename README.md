# Metro Dash

A 3D Subway-Surfers-style endless runner built with vanilla HTML/CSS/JS and [Three.js](https://threejs.org/) (no build step). Sprint down a three-lane railway: jump onto parked subway cars and **run along their roofs**, charge up **ramps** to reach them, dodge **oncoming trains** that barrel toward you, duck low barriers, grab coins, and collect power-ups while the world keeps speeding up.

Power-ups: **magnet**, **boost** (smash through traffic), **jetpack** (soar above everything on a coin stream) and **hoverboard** (absorbs one crash). And watch your back — crash once and the **inspector** sprints up right behind you; crash again before you've shaken him and he catches you. Survive a few seconds clean and he falls back.

## Run

The game loads ES modules and `.glb` assets, so it must be served over HTTP (not opened as a `file://`).

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Three.js is pulled from a CDN via an import map — no `npm install` required.

## Controls

| Action       | Keyboard            | Touch        |
| ------------ | ------------------- | ------------ |
| Change lane  | `←` `→` / `A` `D`   | swipe left/right |
| Jump         | `↑` / `W` / `Space` | swipe up     |
| Slide        | `↓` / `S`           | swipe down   |
| Start / retry| `Enter` / button    | tap          |

## Project structure

```
index.html              import map, canvas mount, HUD markup
css/style.css           HUD, overlays, responsive layout
js/
  config.js             tunables, colour palette, asset manifest
  main.js               bootstrap + render loop
  core/
    SceneManager.js     scene, camera, renderer, lights, resize
    AssetLoader.js      async GLB loading + instancing + fit helpers
    InputController.js  keyboard + swipe -> semantic actions
  game/
    Game.js             state machine, scoring, power-ups, collisions
    Player.js           character, animation mixer, lanes, jump, slide
    TrackManager.js     infinite recycled ground + side decor
    Spawner.js          pooled obstacles / coins / power-ups
    Collision.js        AABB overlap test
  ui/HUD.js             score, coins, banners, overlays
assets/models/          15 GLB models + textures
```

## Assets & credits

- **Character** — `RobotExpressive.glb` from the [three.js examples](https://github.com/mrdoob/three.js) (MIT). Provides the `Running`, `Jump`, `Sitting` and `Idle` animation clips used in-game.
- **Vehicles & obstacles** — [Kenney Car Kit](https://kenney.nl/assets/car-kit) (CC0).
- **Trains** — [Kenney Train Kit](https://kenney.nl/assets/train-kit) (CC0). Subway, bullet and locomotive cars; ramps and rails are generated procedurally.
- **Buildings, trees & roads** — [Kenney Starter Kit: City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder) (CC0).

All third-party assets are public-domain (CC0) or MIT-licensed and free for commercial use.
