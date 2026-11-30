# Discovery Lab game kit (`engine/game/`)

Shared, additive building blocks for hyper-real, game-feel simulations and bonus rounds. Nothing here
changes existing engine files; existing games keep working. Read this, not the source, before building a game.
Live smoke test: `engine/game/demo.html`.

```js
import { sfx, muteButton, createJuice, createQuality, loadThree, loadModel, cloneModel,
         modelCredits, disposeTree, createPhysics } from "<path>/engine/game/index.js?v=1";
```

| Module | What it gives you |
|---|---|
| `audio.js` | Synth sound, no files. `sfx.play("click\|pickup\|correct\|wrong\|thud\|whoosh\|splash\|levelup\|win\|tick")`, `sfx.streak(n)` (rising pitch), `sfx.hum()`, `sfx.music()`. Silent until first tap, remembered per device. **Put `muteButton()` in your game UI** (it also silences read-aloud). Wrong = soft bonk, never a buzzer. |
| `juice.js` | `createJuice({camera, host})`: `shake`, `fovPunch`, `pop(text,x,y)`, `burst`, and `combo.hit()/miss()` (x1/x2/x3/x5 at streaks 0/3/6/10; a miss only resets the multiplier). Call `beforeRender(dtMs)` / `afterRender()` around `renderer.render`. Skips motion under reduced-motion. |
| `quality.js` | `createQuality()`: Low/Medium/High tiers, auto-downgrade when frames are slow, override with `localStorage dl-gfx`. `apply(renderer,{lights})`, `frame(dtMs)`, scale particles with `settings.particles`, only use bloom when `settings.bloom`. |
| `assets.js` | Vendored Three r128 + GLTFLoader + SkeletonUtils. `loadModel(url)` (cached), `cloneModel(model)` -> `{root, play("walk"), update(dt)}`, `modelCredits(url)`, `disposeTree(obj)`. |
| `physics.js` | Vendored cannon-es. `createPhysics({gravity})`, `floor()`, `box(mesh,{size,mass})`, `sphere`, `step(dtSec)` (fixed timestep), `setGravity`, `onCollide`. Make gravity a lesson variable (Moon 1.62). |

## Rules for using the kit
- Models: CC0/CC-BY only, licence checked on the file's own page, vendored locally (keep each sim under ~5 MB),
  with a `credits.json` beside them and a visible credit on the page. `demo-assets/demo-cube.glb` is a generated test asset only.
- Game state and timers on `setInterval`/wall clock, never `requestAnimationFrame` alone.
- Always: mute button, keyboard route, reduced-motion respect, non-WebGL fallback, Spanish, no fail state.
- Test on the Low tier and read a real screenshot before calling a game done.

## Not built yet (next steps)
Third-person character controller + chase camera (forward axis is local -Z, see CLAUDE.md 4), interaction
triggers, bloom post-processing addon, real CC0 character/prop packs (Kenney / Quaternius), a flagship game.
