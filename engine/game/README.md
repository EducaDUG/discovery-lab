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

| `controller.js` | Third-person controller: `createController({THREE,camera,canvas,host,character,colliders})`. WASD/arrows, Space (double jump), Q/E or drag to turn camera, touch joystick + jump button, damped chase camera (camera is BEHIND: forward = (-sin yaw, -cos yaw)), animations idle/walk/jump. `on.land(collider)`, `on.fall()`, `respawn()`. |
| `obby.js` | Flagship format "Question Climb": `mountObby(host,{lang,questions:[{q,options,answer,hook}],onFinish})`. Answers are labelled platforms you jump onto (quiz inside the action), combo, soft-bonk + memory hook on a miss, no fail state (falling = back to last hub), recap screen, button-quiz fallback without WebGL. Demo: `obby-demo.html`. Live in `sim-plant-biology` as a second bonus option. |
| `interact.js` | `createTriggers()` proximity zones, `createDialogue(host)` speech-bubble box, `makeBadge()` "!" sprites, `tint()` to recolour cloned characters (NPC variety). |
| `quest-hub.js` | Second format "Village Quests": open island hub with 3 tinted villagers (NPCs) who ask the questions in a speech bubble; answers are labelled blocks you walk into, carry (touch another to swap) and deliver by walking to the villager. Right = coins + chime + combo; wrong = soft bonk + the right block pulses + memory hook, quest still completes. Beacon rises at the end, recap screen. `mountVillageQuest(host,{lang,questions,onFinish})`, demo `quest-demo.html`; `api.tick(ms)` steps the game for tests. Live in `sim-nutrition-and-health`. |
| `cannon-quiz.js` | Third format "Crate Cannon": no avatar; Aim/Angle/Power sliders (or arrows, Q/E, Space) fire a real cannon-es ball at answer crates on pedestals; first crate touched = your answer; dotted preview arc teaches projectile motion; `gravity` option (Moon 1.62). Miss = retry, no penalty. `mountCrateCannon(host,{lang,questions,gravity,onFinish})`, demo `cannon-demo.html`. Live in `sim-separation-station`. |
| `common.js` | Shared shell for NEW mechanics: `createShell` (HUD, toast, mute, grade(), recap, fallback quiz), `stage3d` (renderer, sky, lights, quality), `fitModel`, `labelSprite`. |
| `boss-quiz.js` | Boss Quiz: arena boss; stand on the right pad (2.5 s locks it in or the 16 s countdown ends); wrong pads shove you back. Cost time, never health. |
| `door-runner.js` | Door Runner: auto-run, steer lanes (A/D, arrows, swipe, buttons), run through the right door; S/Slow = slower pace. |
| `hunt-quiz.js` | Treasure Hunt: orbit the island, tap scenery to inspect, answer coins reveal labels, tap again/Enter to choose; N cycles coins (keyboard route). |
| `mystery.js` | MYSTERY PICKER - `mountMystery(host,{lang,questions,onFinish})` picks a random format from all six, never one of this student's last 3 (localStorage `dl-gk-recent`), random sky; replay picks a new one. Sims should use this for bonus rounds. |
| `claw-quiz.js` | Claw Machine: a claw sweeps over the answer prizes; Space/Enter/DROP/tap drops it (Slow claw toggle). Miss = retry. |
| `popup-quiz.js` | Pop-Up Garden: crates pop out of holes in turn; tap one or press 1-4; "Hold them up" toggle removes all timing. |
| `tilt-quiz.js` | Marble Tilt: tilt (arrows/WASD/pad) the gravity vector of a real cannon-es world and roll the marble into the answer pocket; Reset is free. |
| `balloon-quiz.js` | Balloon Shoot: mouse/finger/arrows aim a crosshair, click/Space fires, 1-4 pops directly; balloons loop forever (no pressure). |
| `push-quiz.js` | Crate Push: third-person avatar shoves labelled crates (cannon-es, kinematic pusher) into a golden ring; walls + speed cap stop tunnelling; stray crates respawn. |
| `hopper-quiz.js` | Hopper Drop: drag a crate into the machine; released elsewhere it slides back; Drop buttons and arrows+Enter are the non-drag route. |
| `flash-quiz.js` | Flashlight Night: dark island, torch beam (mouse/finger/arrows) reveals answer coins; Enter/click picks a lit coin; N cycles coins. |
| `wheel-quiz.js` | Prize Wheel: slow wheel, BRAKE (Space/click) glides to a stop on the sector under the pointer; Slow toggle. |
| `basket-quiz.js` | Basket Catch: slide a basket (mouse/finger/arrows/buttons) under the falling right crate; crates loop, Gentle fall toggle. |
| `glider-quiz.js` | Sky Glider: auto-flight, steer (arrows/WASD/pad/pointer) through the labelled ring; Space/Slow eases pace. |
| `maze-quiz.js` | Maze Walk: tile-step hedge maze (arrows/WASD/pad), answer coin at each corridor end, walls block, free to walk back. |
| `lift-quiz.js` | Elevator Express: glass lift, Up/Down between floors (each floor = an answer), Enter/Open doors to choose. |
| `mysteryCard(opts)` (in `mystery.js`) | ONE-CALL bonus card for a sim: `anchorEl.after(mysteryCard({lang, questions:[{q,options,answer,hook}], onFinish}))`. Write 6 NEW concept questions per sim (never reuse the assessed Knowledge Check - it would leak answers). |

## FORMAT ROTATION RULE (read `formats.json` first)
Never reuse the same bonus format in the same course, and never one of the last 3 formats used sitewide. `formats.json` is the registry and log; add your entry in the same commit. Note: `sim-fraction-training-camp` already has its own cannon game - do not add Crate Cannon there.

## Models
`models/kenney-platformer/` = Kenney Starter Kit 3D Platformer (CC0, README-verified; credits.json). Character has idle/walk/jump clips. Models reference `Textures/colormap.png` - always copy the Textures folder with any glb.

## Rules for using the kit
- Models: CC0/CC-BY only, licence checked on the file's own page, vendored locally (keep each sim under ~5 MB),
  with a `credits.json` beside them and a visible credit on the page. `demo-assets/demo-cube.glb` is a generated test asset only.
- Game state and timers on `setInterval`/wall clock, never `requestAnimationFrame` alone.
- Always: mute button, keyboard route, reduced-motion respect, non-WebGL fallback, Spanish, no fail state.
- Test on the Low tier and read a real screenshot before calling a game done.

## Not built yet (next steps)
Bloom post-processing addon, more CC0 packs (Quaternius animals/nature, Kenney
space/city kits) for other subjects, more formats on the controller (hub world, escape room, boss quiz).


## Worlds and pace (added 2026-11-30)
- `WORLDS` in `common.js`: 11 art directions (meadow, desert, snow, volcano, space, candy, night, sunset, forest, autumn, ocean). A world sets sky, fog, hemisphere/sun light, exposure, a colour tint multiplied onto every Kenney/untextured model, ambient particles (snow, embers, fireflies, dust, stars, sparkles, leaves) and the answer-sign style (plain/sign/parchment/stone/neon). `stage3d(sh,{world:"desert"})`; each game has a default; `mountMystery` passes a random world that is not one of the last 3 played. Add a world = add one entry.
- Pace: `sh.pace()` scales game time (Chill / Normal / Turbo button in every shell game, saved per device). Games must call `tick(d * sh.pace())`.
- Kit version stamp is now `?v=4` everywhere (bump ALL kit imports together whenever a kit file changes, including the sims' `engine/game/mystery.js?v=` import, or returning students get stale code).


## Excitement and variety layer (added 2026-12-01, `common.js` shell + `mystery.js`)
- **Speed-bonus clock** under the question: 24 s divided by pace; `grade()` adds up to +60 points for a fast right answer (x2 on the "speed" twist). It costs bonus points only, never health.
- **Combo banners** (COMBO x2/x3, ON FIRE x5, LIGHTNING) and bigger bursts on milestones.
- **Twists** (`opts.twist`): `double` (all points x2), `speed` (bonus x2), `fever` (combo climbs every 2 answers). Mystery picks one per play (never the same twice in a row) and shows it on the reveal card and as a chip in the game.
- **Shuffle**: `shuffleQuestions(qs)` (exported from `mystery.js`) randomises question order and each question's options, remapping `answer`; Mystery applies it on every play, so no play looks like the last.
- Kit stamp is `?v=5` (bump ALL kit imports together, incl. the sims' `engine/game/mystery.js?v=` import).


## Set-dressing and question shapes (added 2026-12-01)
- **Packs** (all CC0 Kenney, credits.json beside each): `models/kenney-platformer`, `kenney-city`, `kenney-racing`, `kenney-fps`. Always vendor a pack's `Textures/colormap.png` with it.
- **Set-dressing:** `stage3d(sh,{world, dress:{center:[x,z], y, count, inner}})` scatters bobbing floating islets carrying props from the world's pack around the play area (fire-and-forget, tinted by the world). Enabled in boss, hunt, popup, push, flash, basket, claw, maze. Add it to a game by adding the `dress` option; pick `center` = the middle of the play island.
- **Question shapes** (`expandQuestions` in `mystery.js`, applied on every play before the shuffle): `{type:"tf", q, answer}`, `{type:"num", q, answer, unit, step}`, `{type:"order", q:"... {pos} ...", pos:"first|second|third|last", items:[correct order]}`, `{type:"match", q:"... {a} ...", pairs:[[a,b],...]}`. Plain `{q, options, answer}` still works. Write text with `L(en,es)`; tf uses built-in True/False/Verdadero/Falso.
- **Rule for future sims:** the Mystery game is the OPTIONAL bonus game after the simulation, not the simulation. Every new sim keeps its own Investigate stage with the three hands-on moments, uses its OWN bonus questions (never the assessed Knowledge Check), and gets a `mysteryCard` by default.
- Kit stamp is `?v=6`.


## Real order and match games (added 2026-12-01)
- `order-quiz.js` (`mountSortLine`): drag scrambled blocks into numbered slots (swap on occupied), CHECK/Enter, one second try then the correct order + hook. Keys: Left/Right pick a block, 1-9 place it, Enter checks. Non-WebGL fallback = numbered list with up/down buttons.
- `match-quiz.js` (`mountMatchBoard`): tap a left crate then its right partner; ropes link correct pairs, wrong links bonk and unlink for free; graded when all linked (clean board = right). Keys: letter then number. Fallback = dropdowns.
- Question items: `{type:"order", topic?, items:[correct order...], q:"... {pos} ...", pos, hook}` and `{type:"match", topic?, pairs:[[a,b],...], q:"... {a} ...", hook}`. The same items also feed the pick-one games (expanded each play), so ONE bank serves all 20 games. Mystery offers Sort Line / Match Board only when the bank has order items (>=3 items) / match items (>=3 pairs).
- Shell `grade(qi, picked, goodMsg, qOverride)`: pass `{q, options:[correctText], answer:0, hook, wrongHtml}` as `qOverride` for custom rounds (picked 0 = right, -1 = wrong).
- Kit stamp is `?v=7`.
