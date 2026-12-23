# GAME_INNOVATION_REGISTRY

Creative memory for every Discovery Lab / MoreHumanEd game. **Read this before designing any game; update it in the same commit that ships one.** Rule source: CLAUDE.md section 34. Technical rotation data stays in `engine/game/formats.json`; this file records the *design* (what the player does, how it looks, what must not be repeated).

## Entry template (copy for every new game)

- **Title / sim / course / date**
- **Educational objectives**
- **Genre** and **core gameplay loop** (one sentence: what the player does every few seconds)
- **Primary / secondary mechanics**
- **Camera perspective**
- **Artistic direction** (render approach, palette, lighting)
- **Control system**
- **Progression system**
- **Environmental design**
- **Physics / simulation systems** (what the science drives)
- **Distinctive innovations**
- **Similarities to previous games**
- **Do not repeat without substantial transformation**
- **Concepts considered (min. 5) and why this one won**

## Baseline audit, 2026-12-23 (honest assessment of the existing portfolio)

**Pattern Diego has flagged and this audit confirms:** the 20 kit games (obby, hub-quest, crate-cannon, boss-quiz, door-runner, treasure-hunt, claw-machine, pop-up-garden, marble-tilt, balloon-shoot, crate-push, hopper-drop, flashlight-night, prize-wheel, basket-catch, sky-glider, maze-walk, elevator-express, sort-line, match-board) are **prototypes that share one loop: a question appears, answers are objects in a Kenney-style island scene, the player picks one by position/timing**. Only the motion varies. Mystery randomises the *wrapper*, not the loop. The concept is "multiple choice with a skin" and is exactly what section 34 forbids as a default.

Mechanics with genuinely different loops already shipped in individual sims (keep as reference, not templates): Beam Bender (aim-and-reflect), Defence Force (auto-battler), Niche Nibbler (.io arena), Tide Pilot (race with tide physics), Reflex Ruler Catch (physics-driven timing), Focus Frenzy (precision instrument), Fraction Stack (build-and-balance), Lumber Orders (tycoon), Anatomy Wordle, Evidence Crossing (Frogger), Spider Snake, Perimeter Pac (classic reskins), Hazard Hunt (3D scene hunt), Breath Conductor.

**Overused, do not repeat without transformation:**
1. Answer-as-object-you-pick (any "choose the right crate/door/ring/coin/balloon/pad").
2. Kenney island/platform set-dressing as the stage.
3. 120 s timer + speed-bonus + combo banner wrapper.
4. Floating "question box" HUD over a 3D scene.
5. Tunnel/lane/runner and conveyor genres.
6. Quiz questions as the game rule (the concept should be the physics, not the prompt).

**Underused territory (prefer next):** ecosystem/evolution simulations where the student's changes cause emergent outcomes; scale-travel/microscopic exploration; engineering/construction with real load or flow; detective investigation with evidence boards; time manipulation; procedural worlds; first-person exploration; sandbox experimentation with no quiz at all (the PDF evidence comes from logged trials, not multiple choice).

## Game entries

*(No entries yet under the section 34 standard. First new game adds the first entry below.)*
