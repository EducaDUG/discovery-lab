# Videogames in Discovery Lab: catalogue, build method, and the modern (Roblox / PlayStation) direction

Written 2026-11-29 for Diego and for any designer or Claude session who needs to build or extend the games.
Part 6 is a portable prompt for other websites.

---

## 1. Rules every game follows

- **Bonus, never mandatory.** Always skippable, carries no marks.
- **No fail state.** No lives. Wrong answer = streak resets, the right answer plus a one-line memory hook appears in place, play continues. Urgency comes from a clock or objective, never from health.
- **About 2 minutes of real play**, set by wall-clock time, not item count.
- **Real pictures on every item** (licence-checked photos or purpose-drawn illustrations of the real object). Never a bare text tile or an emoji.
- **Real 3D look:** vendored Three.js, ACES tone mapping, soft shadows, fog, procedural textures, particles, continuous idle motion.
- **Always accessible:** always-visible mute button, full keyboard play, reduced-motion fallback, calm non-WebGL fallback.
- **Spanish and location-aware units** on every game.

## 2. Games built so far

| Mechanic | What the student does | Where used |
|---|---|---|
| Tunnel-rush (`engine/arcade.js`) | Items fly down a 3D tunnel; tap the lane / press 1-9 in time | Five Kingdoms, Fraction Bakery |
| Rover-quest (`engine/quest3d.js`) | Drive a third-person rover, collect items matching a cycling banner | Vertebrate Sorting, Fraction Multiplication, Spaceship Earth |
| Sorting conveyor (`conveyor.js`, local) | Photos ride a belt; divert each into the right bin | Seed Germination "Sowing Sorter" |
| Timing / rhythm catch | Catch a sweeping needle or marker at the right instant | Blue Planet, Meteor Shower Watch, Pulse Catcher |
| Precision instrument | Operate a realistic control room within tolerance | Grid Commander "Frequency Control Room" |
| Hidden-object hunt | Orbit a 3D scene, tap what matches the prompt | Orchard crate hunt, Camouflage Safari |
| Tycoon / resource loop | Run a system with money and stock that visibly move | Greenhouse Tycoon, Selective Breeding Ranch, Ocean Power Grid, Exam 2 |
| Steer-through-the-answer runner | Steer into the door that is the answer | Exam 3 |
| Launch-and-land | Aim and fire at an answer board | Exam 4 "Reaction Range" |
| Build-and-assemble | Answer, then a real 3D part flies into its slot | Exam 5 "Bone Builder" |

Inside Investigate every simulation also needs three separate hands-on "things move" moments.

## 3. Still on the menu (already agreed)

Race / vehicle control, build-and-balance, auto-battler tug-of-war, grow-by-collecting arena (.io style),
reskinned classics (Frogger, Wordle, Tetris, Pac-Man), speech-bubble shooting gallery, Canvas-2D pseudo-3D,
cosmetic avatar choice. Rejected: compiled game engines (Godot/WebAssembly), because they are opaque and need a build step.

## 4. The modern direction: games that feel like Roblox / PlayStation

Honest framing: a browser game on a student's school Chromebook cannot match console fidelity.
What we can do is borrow the structure that makes those games feel big, and use the realism levers a vendored Three.js gives us.
What makes Roblox and PlayStation games feel different from arcade rounds:

**A. A character and a world, not a screen.** The student is an avatar (customisable) in a place with
landmarks, a day-night cycle, weather, NPCs and a reason to be there. The learning is the story.

**B. Directly controlled third-person movement with real physics:** run, jump, climb, grab, push, carry.
Recommended: capsule collision plus gravity written locally, or vendored `cannon-es` (plain JS, MIT).
Do not use a compiled physics binary.

**C. Real models and animation, not primitives.** Vendor `GLTFLoader` and use CC0 / CC-BY characters and props
(Kenney, Quaternius, Poly Pizza, Khronos sample models) with `AnimationMixer` idle / walk / run / jump / celebrate.
Check each licence on its own page and credit it, exactly as for photos.

**D. Cinematic feel:** an intro fly-through camera, a chase camera with damping, camera punch on impacts, depth of field
or bloom (vendor the Three.js post-processing addons only when needed), ACES tone mapping, soft shadows, volumetric-looking fog and god rays.

**E. Progression that sticks:** XP, levels, unlockable avatar skins and hats, collectibles, badges, daily streaks,
chapter maps, a trophy shelf. Cosmetic only, never a hidden difficulty.

**F. Quiz inside the action**, not as a checkpoint form: answers are doors, platforms, NPC dialogue choices, boss
attacks or levers the student walks to. Wrong answer = the world reacts and shows the right answer plus a hook; play continues.

### Game formats to adopt (each maps to learning content)

1. **Obby / parkour course (Roblox classic).** Checkpoints are questions; the correct platform holds, the wrong one gives way and respawns the student a few steps back with the answer shown. Good for ordered processes and sequences.
2. **Open hub world with NPC quests.** A small island or lab campus; NPCs give missions ("find three adaptations"), the student explores and returns. Good for revision across several topics.
3. **Boss battle with quiz attacks.** Answer to dodge or charge a counter. Boss health is a progress bar; no player death, only time cost.
4. **Third-person adventure / escape room.** Collect clues, solve puzzles in a lit 3D room, unlock the next area.
5. **Race (Mario Kart style).** The subject variable changes handling (friction, pH, translation accuracy). Race a ghost.
6. **Creature or specimen collector (Pokemon style).** Catch organisms by classifying them correctly; fill a living pokedex.
7. **Base builder / survival-craft.** Gather resources by answering, build a habitat or power grid that must stay balanced.
8. **Tower defence.** Place the correct "tool" (enzyme, fraction, grammar rule) for each incoming wave.
9. **Cooking / time-management (Overcooked style).** Orders are problems; ingredients are answers; the kitchen is the 3D scene.
10. **Physics puzzle (Angry Birds / Poly Bridge).** Build or launch to satisfy a real constraint (angle, force, load).
11. **Turn-based RPG duel.** Moves are concept cards; type advantages mirror real relationships (acid vs base, predator vs prey).
12. **Flight or exploration sim.** Pilot through a solar system, bloodstream or ecosystem and answer at waypoints.
13. **Rhythm / timing.** Metronome-paced vocabulary or reaction-endpoint games, always generous with retries.
14. **Reskinned universal formats** (Wordle, Frogger, Tetris) when a tutorial would cost more than the learning.

### Quality bar before any game ships

- A character or camera the student can feel (weight, momentum, damping).
- Real textures or photos, real models where a character is involved, continuous background motion.
- Juice on every hit and miss: particle burst, floating score, flash, camera punch.
- Clear goal, visible progress, a satisfying ending screen (never "you failed").
- Plays on a phone, tablet and Chromebook; works from keyboard only; works in Spanish.

### Sound: approved with mute (2026-11-29)

Diego approved sound effects and music with mute. Short synthesised (Web Audio) or CC0 effects and optional light music, one shared audio helper with a master switch that also silences read-aloud, an always-visible mute button in every game, start muted until the first tap, remember the choice per device, no sudden loud sounds, no flashing.

---

## 6. Portable prompt for other websites

Copy everything inside the box into a new chat for any other website.

```
You are designing the videogames for my website. They must feel like modern games (Roblox, PlayStation, Nintendo),
not old-fashioned arcade rounds, while still supporting the learning or purpose of the site.

BEFORE WRITING ANY CODE
1. Tell me, in a short list, which game FORMAT you will use and why it fits the content. Pick from: obby/parkour course,
   open hub world with NPC quests, boss battle, third-person adventure or escape room, race, creature collector,
   base builder, tower defence, cooking/time-management, physics puzzle, turn-based duel, flight/exploration,
   rhythm/timing, reskinned classic. Never use the same format twice in a row across the site, and check which
   formats already exist on the site before choosing.
2. Plan at least three moments in the main experience where the user manages something and watches it visibly
   move (not just a slider and a number), plus one full videogame moment of about two minutes.

DESIGN RULES
- The player is a character in a world with a goal and a story, not a screen with buttons. Offer a cosmetic avatar choice.
- Third-person or first-person control with believable physics (gravity, momentum, collision). Real models and
  animation where a character is involved (glTF from CC0 / CC-BY sources, licence checked and credited).
- Cinematic camera: intro fly-through, damped chase camera (it sits BEHIND the character), camera punch on big moments.
- Realistic rendering with Three.js: ACES tone mapping, soft shadow maps, physically based materials, fog,
  real textures or photos, particles (THREE.Points), continuous idle motion, starfield or ambient dressing.
- Never flat-shaded primitives in an empty background. Never a bare text tile or emoji standing for a real object:
  use a real photo or a drawn illustration of the real thing.
- Quiz or decisions happen INSIDE the action (doors, platforms, NPC dialogue, boss attacks), not as a stop-and-answer form.
- Wrong answers never kill or fail the player. The world reacts, the right answer plus a one-line memory hook appears
  in place, and play continues. Urgency comes from a clock or objective, never lives or health.
- Progression: XP, levels, unlockable cosmetics, badges, streaks, a clear finish screen with a recap.
- Juice on every success and miss: particle burst, floating score, brief colour flash, camera or scale punch.
  No flashing or strobing, ever.

TECHNICAL RULES
- Plain ES modules, no build step if possible. Vendor libraries locally instead of loading from a CDN when the site
  must work on filtered school networks (otherwise state which CDNs you use).
- Keep three layers separate: game state (plain object; timers on setInterval/wall-clock, never requestAnimationFrame
  alone), scene (only draws the state; requestAnimationFrame for cosmetic motion), controls (real <button> elements,
  keyboard, virtual joystick; do not answer by clicking on 3D objects).
- Content (items, questions, hooks) lives in a data/config file, not hard-coded in the scene. Shuffle option order.
- Persist progress so a reload resumes.
- A calm non-WebGL fallback version of the same game, and a reduced-motion mode.
- Sound effects and music are welcome (short, synthesised or CC0), but every game must have an always-visible mute button, start muted until the first tap, and remember the choice.

QA BEFORE YOU CALL IT DONE
- Mount the game, screenshot it mid-play, and confirm every item shows a real picture and the scene is alive.
- Test with real single clicks and taps (not only synthetic events), on round 2 and later (not only round 1),
  at phone width, with keyboard only, and after a reload mid-game.
- Report which format you chose, what the three hands-on moments are, and anything you could not verify.
```
