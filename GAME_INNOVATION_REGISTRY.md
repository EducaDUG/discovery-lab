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

### Bone Budget: Design a Skeleton That Survives (Lesson 24, Lower Secondary Stage 2 Biology, 2026-12-23)
- **Educational objectives:** the three jobs of the skeleton (protect, support, move) as trade-offs; load path = weakest link; mass costs energy; variation and natural selection over generations; best design depends on habitat.
- **Genre / core loop:** evolution design sandbox. Spend a fixed budget of bone, test the creature through a hard day, redesign; then release a herd and steer evolution by choosing the habitat.
- **Primary / secondary mechanics:** budget allocation with live stats; deterministic hazard day with explained causes; population-genetics herd (survive, breed, mutate, 5+ generations) with a mean-skeleton chart; mid-run habitat change.
- **Camera:** orbitable 3/4 cutaway of one creature (drag to turn), pulls back to a herd view.
- **Art direction:** translucent flesh over a real, parametric skeleton (bone thickness, rib count, leg length, knee size all follow the budget); four habitats with PBR, ACES, soft shadows, particle bursts, camera punch.
- **Controls:** range sliders with +/- buttons (fully keyboard), habitat buttons, run/generation buttons; no quiz inside the game.
- **Progression:** XP and ranks, four habitat survival missions, one evolution mission; no fail state (a poor design just leaves fewer descendants).
- **Physics / simulation:** `bone-model.js` pure rules: speed from stride x agility with a burden penalty, load capacity from min(spine, legs), absorption = armour/(armour+10), energy cost from mass; seeded herd with point-conserving mutation.
- **Distinctive innovations:** the learning IS the rules (no multiple choice in play); emergent, repeatable evolution (cliffs push skull 20 to ~32 in 5 generations); every event explains its cause in numbers.
- **Similarities to previous games:** shares the Kenney-free procedural look only with the older sim art; otherwise none of the 20 kit games (no answer objects, no timer wrapper, no question box). Reuses engine, not gameplay.
- **Do not repeat without transformation:** "spend a budget then watch" as the only loop; a stat-slider panel under a canvas; herd-as-16-blobs view (make herd members individually watchable next time).
- **Concepts considered:** Rig the Arm (rejected, duplicates the lab), Load Path Lab (close to an existing station), **Bone Budget (chosen)**, Bone Detective (needs new art), Wolff's Workshop (accuracy bar).
- **Known gaps:** minis are simple blobs; creature has no walking skeletal animation beyond a leg swing; trailers/YouTube/LinkedIn package not yet produced.

### Pip's Heat Wand: Penguin Thermal Sandbox (Leap Science, How Matter Changes, 2026-12-23)
- **Educational objectives:** name solid, liquid and gas; see that heating and cooling change state (melt, freeze, boil, condense); gather evidence that some changes can go back (melting, boiling, freezing) and some cannot (cooking an egg); build a simple evidence-based argument. Ages 7-8.
- **Genre / core loop:** thermal sandbox. Aim a heat/cool wand at real things in an isometric ice cabin (stream, ice block with a fish, kettle, chocolate, egg), watch each change, cool it back down, and see what returns. No quiz in play.
- **Primary / secondary mechanics:** continuous energy model (stored heat per object, temperature and state derived from it, latent heat plateaus at melt and boil, one-way egg cooking); a live particle lens showing the same object's particles; Pip the penguin reacts (crosses the ice bridge, eats the freed fish); closing argument sorting "can go back / cannot" checked against what the student did.
- **Camera:** fixed isometric 3/4 view, step-orbit buttons, small sway; aspect-fitted for phones.
- **Art direction:** polar night: aurora sky shader, snow island with strata, rim-lit cabin, glowing coals, steam and ember particles, translucent ice that grows and shrinks, glossy chocolate pool, egg that turns opaque. PBR, ACES, soft shadows.
- **Controls:** pointer or finger moves the wand and hold applies it; arrow keys/WASD + Space/Enter; H heat, C cool; mission chips jump the wand to each object.
- **Progression:** XP and four ranks, six missions, finish card; no fail state.
- **Physics / simulation systems:** `pip-model.js` pure rules (specific heat, latent heat, ambient exchange, clamps). Stream freezes under Cool, ice block frees the fish under Heat, kettle boils to steam then condenses, chocolate melts at 34 C and sets, egg cooks above 62 C and stays cooked.
- **Distinctive innovations:** the concept (energy in = state change; some changes irreversible) is the rule set, so the argument comes from the student's own trials; the particle lens ties the visible object to the tiny-particle model in real time.
- **Similarities to previous games:** direct-manipulation sandbox like Bone Budget, but the student acts on a scene rather than a stat panel. Shares nothing with the kit's pick-an-answer games or mysteryCard.
- **Do not repeat without transformation:** "tool + objects + particle inset" as the next states or forces sim; cute-mascot-reacts-to-success loop.
- **Concepts considered:** Particle Shepherd (top-down herding of particles), Matter Kitchen (sandbox without a story), Ice Cave (first-person, too heavy for tablets), Melt Factory (conveyor, overused), **Pip's Heat Wand (chosen)**.
- **Known gaps:** Pip is built from primitives with simple animation; sound is synthesised effects only.
