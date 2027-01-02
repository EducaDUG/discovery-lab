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

### Spanish 1, Greetings and First Conversations: Echo Tunnel, Plaza Messenger, Classroom Escape, A New Friend (2026-12-29)
- **Educational objectives:** first Spanish sounds, greetings by time of day, tú/usted, classroom phrases, week, weather, a short first conversation. Complete beginners, ages 14-18.
- **Core loops:** hear a word and catch its sign in a moving tunnel; pick the person, walk there and greet correctly; open four door locks with the right phrase; hold a turn-by-turn conversation.
- **Camera / art direction:** warm Salamanca dioramas (night station, square that changes with the sun, classroom with a weather window, café terrace).
- **Controls:** real buttons for every action, tap-on-scene shortcuts, typed answers at higher levels; record-and-compare speaking.
- **Distinctive innovations:** the sun slider changes which greeting is true; each answer form scales with Adaptive Level (tap, tiles, type).
- **Similarities:** answers are still chosen from options at lower levels; character model shared with the kit.
- **Do not repeat without transformation:** ring tunnel; deliver-a-greeting; lock-per-question escape.
- **Concepts considered:** night train journey (chosen for Lab 1), market stall, radio phone-in, photo safari of greetings, escape classroom (chosen for Lab 3), plaza messenger (chosen for Lab 2).
- **Known gaps:** simple block scenery; one character model recoloured; speech is self-checked, not marked.

### Signal Rush, Catch the Vapour, Spot Stop (bonus mini-games, Lower Secondary Stage 2, 2026-12-29)
- Sims: Tissue Clinic, Water Station, Ink Detective. 90 s canvas rounds built on `miniGame()` in `engine/lab-kit.js`; no marks, no fail state, mute button.
- Loops: steer a nerve pulse down the branch to the called muscle; slide a cold plate to condense rising vapour and dodge salt; freeze a dye race when the called colour meets a line.
- Honest originality note: small practice games, not full section 34 studio builds (no five-concept round). Catch the Vapour is close to a basket-catch; Spot Stop is a timing catch like Pulse Catcher. Signal steering is the freshest of the three.
- Do not repeat without substantial transformation: catch-the-falling-object, stop-at-the-line timing.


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

### Meadow Chain: Living Food-Web Sandbox plus Hawk Dive (Leap Science, Follow the Food Chain, 2026-12-23)
- **Educational objectives:** a food chain shows who eats what and which way energy moves (arrow points to the eater); chains start with a plant; herbivore vs carnivore vs bird of prey and the features that go with each (side eyes and flat teeth, front eyes and sharp teeth, hooked beak); removing one link changes the others (no foxes, so rabbits boom and grass shrinks); early counting and addition. Ages 7-8.
- **Genre / core loop:** ecosystem sandbox with live agents. The student plants grass and places rabbits, mice, foxes and a hawk in a 3D meadow. Animals run real hunger, eating, fleeing, hunting and breeding rules; glowing energy arrows fly from food to eater; a live chain strip shows which chains are alive. Four ranger jobs (build a chain, take a link away and repair it, look closer at real photos, be the hawk) sit on top of the sandbox; free play continues afterwards.
- **Primary / secondary mechanics:** `meadow-sim.js` pure agent rules on a wall-clock `setInterval`; take-a-link-away experiment with a measured balance goal (3 to 10 rabbits, 3+ grass patches, one fox, held for 15 s); third-person hawk flight with a dive that slows you down (real catch radius and height test); photo hotspot comparison; ordering the chain.
- **Camera:** damped chase camera behind a 3/4 ranger view (Q/E turn, wheel zoom) in ranger mode; low third-person chase with FOV widening in dive for the hawk.
- **Art direction:** sunlit painterly meadow, PBR, ACES, soft shadows, procedural grass-and-flower ground, rolling rim hills, trees and a pond, butterflies and drifting clouds, real CC0 fox model, procedural rabbit, mouse and hawk.
- **Controls:** arrow keys or WASD move the ring, Space places, 1-5 pick the tool, Q/E rotate; on-screen pad and Place button; tap the meadow to place; hawk steers with left/right, Up speeds, hold Space to dive.
- **Progression:** XP ranks (Seedling Scout to Meadow Master), four job chips, finish card, free play; no fail state (hungry animals just wander off).
- **Physics / simulation systems:** energy per animal, regrowing grass, breeding cooldowns and caps, flee vs hunt rules, hawk dive geometry; arrows and catch bursts are driven by sim events.
- **Distinctive innovations:** the take-a-link-away job lets the student cause and then repair a real cascade; the same hawk is a sandbox species and a playable character; the answer to "which way does the arrow point" is shown by energy actually flying in the world.
- **Similarities to previous games:** shares the ecosystem-sandbox spirit of Bone Budget and Pip's Heat Wand (direct manipulation, no quiz inside the play) and the mission-chip HUD pattern of Buddy Boat. No tunnel, lane, conveyor, answer-as-object or timer-wrapper mechanics; mysteryCard deliberately not used.
- **Do not repeat without transformation:** "place animals and watch counts" as the only loop for the next ecosystem sim; a corner photo-hotspot panel as the only comparison tool.
- **Concepts considered:** Meadow Keeper sandbox (chosen core), Be the Hawk dive (chosen as the playable job), Track Detective first-person clue trail, Chain Relay (play each link in turn), Mouth Maker jaw lab. Merged the first two; the others kept for later modules.
- **Known gaps:** rabbit, mouse and hawk are simple procedural shapes without skeletal animation; no bonus mystery game; trailers and YouTube upload follow separately.

### Night Forager: Moonlit Raccoon Forage plus Zoo Diet Tests (Leap Science, Fitting into the Food Chain, 2026-12-23)
- **Educational objectives:** an omnivore eats both plants and animals; classify animals as herbivore, carnivore or omnivore from what they actually eat; where food for people comes from (wheat, hen, cow, apple tree); a personal food chain runs plant, (animal), me; people are omnivores; early counting and addition. Ages 7-8.
- **Genre / core loop:** third-person forager. The student walks a raccoon round a moonlit 3D garden and eats glowing plant foods (round or tall shapes, green rings) and animal foods (wiggly or oval shapes, square red rings) until the diet bars show 3 of each. Three photo-based jobs follow: feed a zoo (every animal is offered a plant bowl and a meat bowl and reacts), pick a lunch box and trace each food to its source, and build the chain behind one food.
- **Primary / secondary mechanics:** free movement with food respawn; diet-bar bookkeeping; a do-it-yourself diet experiment where the animal's real behaviour (eats or turns away) is the evidence for its badge; source matching with real photos; ordered chain building ending in "me".
- **Camera:** fixed-direction follow camera (up arrow always walks away from the screen) so steering never reverses; aspect-fitted for phones.
- **Art direction:** moonlit garden, deep blue sky with stars and a big moon, fireflies drifting, warm lantern glow, soil rows, stone path, pond with moon reflection, ACES, soft shadows.
- **Controls:** arrow keys or WASD, drag on the garden, on-screen pad; panels are tap buttons.
- **Progression:** XP ranks (Night Pup to Omnivore Expert), four job chips, finish card, free play; no fail state, no timer.
- **Distinctive innovations:** the raccoon is the lesson (the student IS the omnivore); classification comes from watching real refusals and acceptances, not from reading a label; shapes plus ring style mean colour is never the only clue.
- **Similarities to previous games:** mission-chip HUD and photo jobs of Meadow Chain; unlike it, the main play is a controlled avatar rather than a placement sandbox. No lanes, conveyor, timer wrapper or answer-as-object; mysteryCard not used.
- **Do not repeat without transformation:** "walk and collect two kinds of thing" as the next sim's only loop; photo bowls with two buttons as the only classification tool.
- **Concepts considered:** Night Forager (chosen), Lunch Truck (sandwich assembly line), Zoo Keeper tycoon, Picnic Raid (stealth), Farm-to-Fork trail (walk backwards through the supply chain).
- **Known gaps:** raccoon and foods are built from primitives; bread, egg and milk use emoji icons next to real source photos; no bonus mystery game; no trailers yet.

### Cap & Trade Market: Find the Price of Pollution (Renewable Energy, Assessing Technologies & The Future Grid, 2026-12-23)
- **Educational objectives:** a cap limits total emissions; permits are tradable; firms with cheap abatement cut more and sell, firms with costly abatement buy, so the same cap is met for less money and total emissions still equal the cap; a market finds a price where buyers and sellers balance; a loose cap gives a $0 price and fails; a rising carbon price makes clean technology cheaper; Kyoto Protocol and EU ETS context. Ages 14-18.
- **Genre / core loop:** policy-market sandbox. Student is regulator: set the cap, slide the permit price until a see-saw balances (or auto-find it), compare cost with and without trading, then run up to ten years of a tightening cap. No quiz inside the play.
- **Primary / secondary mechanics:** `cap-model.js` pure rules (linear marginal abatement cost per firm, bisection clearing price, innovation that cuts costs when the price is high); price-discovery see-saw; yearly cap schedule with chart; wind turbines grow on the hills as clean tech gets cheaper.
- **Camera:** orbitable valley view (drag, wheel, arrow keys), gentle sway.
- **Art direction:** sunny valley, PBR, ACES, soft shadows, four factories with smoke particles, glass towers (height = emissions; pink = buyer, blue = seller), glowing allowance rings, gold permit orbs flying from sellers to buyers, per-firm labels.
- **Controls:** range sliders plus +/- buttons, buttons for auto-price and next year, select for yearly cut; canvas keyboard orbit.
- **Progression:** XP and ranks, six mission chips, finish card; no fail state; no sound.
- **Distinctive innovations:** the student discovers price discovery physically (the see-saw tilts with demand minus supply); the saving from trading appears as a measured number from the student's own cap; the loose-cap failure is a one-slider experiment.
- **Similarities to previous games:** direct-manipulation sandbox like Bone Budget and Pip's Heat Wand; the slider-driven stat panel pattern should not be the next sim's only loop.
- **Do not repeat without transformation:** "sliders plus a table plus a chart" as the only interaction for the next economics sim; make agents (firms) individually controllable or negotiating next time.
- **Concepts considered:** Be a trader at one firm (rejected: narrower), Carbon auction card duel (rejected: pick-an-answer), Policy sandbox with market (chosen), Smog city builder, Permit stock-exchange floor.
- **Known gaps:** no real photos in this sim; factories are simple primitives; trailers, YouTube upload and LinkedIn draft not yet produced.

### Cocoa Cabin Lab: Thermal-Vision Workbench (Leap Science, More Changes in Matter, 2026-12-23)
- **Educational objectives:** heat is produced (flame, friction, light); heat moves from hot to cold; heat is not temperature (a big pot holds more heat than a cup at the same temperature); combining substances (dissolve, fizz/new gas, float, sink); insulation slows heat loss (fair test). Ages 7-8.
- **Genre / core loop:** instrument workbench with a dual-view camera. Four live experiments on one lamplit cabin table; the signature action is toggling THERMAL VISION, which recolours every object by its real temperature, so students see heat move and see which mug is losing it.
- **Primary / secondary mechanics:** hold-to-heat spoon plus dip (heat transfer), ice-cube drops into a cup vs a pot (mass-dependent temperature change), predict-then-pour mixing jar (four outcomes, prediction recorded), four-mug insulation race with live cooling graph at 1x/3x/6x speed.
- **Camera:** station presets with smooth glide plus an overview; labels only in overview.
- **Art direction:** warm lamplit timber cabin with a snowy mountain window, PBR wood and knitted wool textures, glass jar with transmission, additive steam; thermal vision swaps to a dark scene with a blue-to-white heat-map ramp.
- **Controls:** mission chips, press-and-hold buttons (pointer, finger, Space/Enter), T toggles thermal vision, everything works without 3D picking.
- **Progression:** XP and four ranks, four missions, finish card; wrong answers explain and never block.
- **Physics / simulation systems:** `cc-model.js`: Newton cooling per wrap material, outside-surface temperature of insulated mugs (so a well-insulated mug looks cool from outside), ice-cube heat (11 kJ) over water mass, mass-weighted mixing.
- **Distinctive innovations:** thermal vision as a learning lens (invisible heat made visible, first in the library); predictions are logged against outcomes; the fair-test graph is live.
- **Similarities to previous games:** shares the XP/mission-chip frame with Pip's Heat Wand (same module family) but the core loop is different: no wand sandbox, a multi-station instrument bench.
- **Do not repeat without transformation:** "recolour the world by a hidden variable" must be reused with a new variable and scene (pressure, light, speed), not heat again; four-station bench layout.
- **Concepts considered:** Thermal Sandbox (rejected, same as Pip), Potion Lab (too narrow), Heat Detective first-person (too heavy), Sled Courier race (gimmick), **Thermal Cabin Workshop (chosen)**.
- **Known gaps:** mugs are simple lathe shapes; no real photos (all art generated by code); sound is synthesised effects only.

### Squirrel Year: Seasonal Cache Survival (Leap Science, Animal Habitats, 2026-12-24)
- **Educational objectives:** define habitat; cite evidence why an animal lives there; seasonal behaviour (caching, hibernation, migration, winter coat); life and habitat of a squirrel; build a habitat model. Ages 7-8.
- **Genre / core loop:** third-person creature life across four seasons in one 3D oak wood. Explore for needs, cache, recover from memory, rebuild.
- **Primary / secondary mechanics:** player-chosen acorn caches recovered later from spatial memory (warmer/colder sniff); unrecovered caches sprout into saplings where they were left (emergent); nest building; habitat model with several valid solutions.
- **Camera:** follow camera behind the squirrel; fixed overview for the model patch.
- **Art direction:** soft rounded storybook wood; the same geometry re-lit and re-coloured per season, snow caps, falling leaves, snow and petals.
- **Controls:** arrows/WASD plus Space, on-screen pad, hop-to buttons as the no-dexterity route, buttons-only fallback without WebGL.
- **Progression:** XP, four ranks, four missions, finish card; nothing fails.
- **Distinctive innovations:** the student's own choices and forgetting change the next season's world.
- **Similarities:** shares the XP/mission-chip frame with the Leap family; third-person animal movement relates to Night Forager (that is night foraging and diet, this is memory across seasons).
- **Do not repeat without transformation:** cache-and-recall; same world re-skinned by season.
- **Concepts considered:** Habitat Detective (quiz in costume), Habitat Builder alone (thin), Season Dial (passive), Animal Estate Agent (too much reading), **Squirrel Year (chosen)**.
- **Known gaps:** animals are built from simple rounded shapes; no real photos; synthesised sound only.

### Shape Shifter: live three life cycles (Leap Science, Life Cycles, 2026-12-24)
- **Educational objectives:** life cycles of a frog, a butterfly and a grasshopper; complete vs gradual change (chrysalis vs moulting); water-to-land change; the cycle starts again. Ages 7-8.
- **Genre / core loop:** embodiment adventure. The student IS the animal; each life stage swaps the 3D body and therefore the abilities (hatch, tail-swim, kick, tongue catch, crawl and grow, hold still while days pass, moult leaving a husk, fly). After each life the stages are ordered from photos.
- **Primary / secondary mechanics:** verbs that change with the body (press, collect, hold, tongue aim); sequencing cards, comparison questions, typing.
- **Camera:** high follow camera, closer for eggs and chrysalis.
- **Art direction:** bright soft habitats (pond, flower garden, summer meadow) with rounded low-poly creatures.
- **Controls:** arrows/WASD, Space, drag, on-screen pad and one action button.
- **Distinctive innovations:** the control scheme itself is the lesson; moulted skins stay in the world.
- **Similarities:** XP/mission-chip frame of the Leap family; third-person collecting relates to Night Forager (diet) and Squirrel Year (seasons).
- **Do not repeat without transformation:** body-swap life stages.
- **Concepts considered:** Shape Shifter (chosen), Life-Cycle Time Machine (scrub a slider), Pond Nursery tycoon, Metamorphosis Detective, Life-Cycle Race board.
- **Known gaps:** simple rounded creatures; no mystery bonus game; no froglet-to-frog transition animation.

### World Shaper: Climate Terraforming Diorama (Leap Science, Biomes Around the World, 2026-12-24)
- **Educational objectives:** characteristics of desert, tundra, forest, grassland and aquatic biomes; observe animals in each; biome versus habitat; build a biome diorama. Ages 7-8.
- **Genre / core loop:** god-game diorama. Three climate sliders (warmth, rain, sea) morph a floating island live; animals react until the conditions suit them.
- **Primary / secondary mechanics:** continuous climate control with emergent biome; animal rescue by inverse reasoning; classify biome or habitat; open-ended diorama with several valid solutions.
- **Camera:** orbiting overview, drag or buttons.
- **Art direction:** toy-like floating island in a blue sky; props grow and shrink, ground recolours, rain or snow and clouds follow the sliders.
- **Controls:** native range inputs (keyboard and touch) and buttons; no dexterity needed; works without WebGL.
- **Progression:** XP, four ranks, four missions, finish card.
- **Distinctive innovations:** the whole world is the input device; climate causes biome.
- **Similarities:** XP/mission-chip frame shared with the Leap family; unlike earlier games there is no avatar.
- **Do not repeat without transformation:** slider-morphed diorama.
- **Concepts considered:** balloon flight round a globe (mostly watching), biome sorting cards (quiz in costume), safari photo hunt (close to Squirrel Year exploring), diorama placing only (no cause and effect), **World Shaper (chosen)**.
- **Known gaps:** biome rules are simplified for age 7; simple shapes; no real photos.

### Leaf & Bean: leaf hunt, winter test, bean bed (Leap Science, Patterns and Cycles of Plants, 2026-12-24)
- **Educational objectives:** tree parts and leaf shapes; deciduous vs coniferous and why; bean life cycle and what each stage needs. Ages 7-8.
- **Genre / core loop:** explore, predict and watch, then tend. Collect leaves on foot, predict and run the seasons on two trees, raise a bean by choosing what it needs.
- **Primary / secondary mechanics:** walking collection; prediction then season controls; need-choice gardening with visible growth; photo sequencing, typing.
- **Camera:** follow camera in the park; fixed two-tree stage; cut-away soil view.
- **Art direction:** bright low-poly park with drawn leaf outlines, autumn leaf fall, snow, soil cross-section.
- **Controls:** arrows/WASD or drag to walk; buttons for everything else.
- **Distinctive innovations:** the maple really sheds into the snow while the pine stays; the plant grows stage by stage from the student's choices.
- **Similarities:** walking collection relates to Night Forager; seasons relate to Squirrel Year (there the animal lives them, here two trees are compared).
- **Do not repeat without transformation:** two-subject season comparison; need-button growing (Module 29 and 30 are also about plants and must play differently).
- **Concepts considered:** Leaf & Bean (chosen), Leaf museum curator, Tree builder, Forester survival, Bean time-lapse scrubber.
- **Known gaps:** no mystery bonus game; trees are simplified.

### Seed Flyer: wind flight, plant nursery, dimming sun (Leap Science, Growing Plants, 2026-12-24)
- **Educational objectives:** what a seed needs; very different plant types and their water/light needs; the sun as the start of a food chain. Ages 7-8.
- **Genre / core loop:** glide and land, tune and observe, predict and cause.
- **Primary / secondary mechanics:** steering a falling seed onto terrain (the ground decides the outcome); two-setting care of four plants with droop/thrive feedback; sunlight slider with a delayed knock-on through grass, rabbit and fox; typing.
- **Camera:** high follow view of a meadow; fixed nursery bench; side-on food chain stage.
- **Art direction:** bright low-poly meadow, terracotta bench, whole scene darkening with the sun.
- **Controls:** arrows/WASD for flight; buttons and a slider otherwise.
- **Distinctive innovations:** the landing site is the answer; the loss of light travels visibly, one link at a time.
- **Similarities:** landing relates to launch-and-land formats; the chain relates to Meadow Chain (there the student runs the animals, here only the sun).
- **Do not repeat without transformation:** steer-to-land; per-item water/light pickers (Plant Needs, the next topic, must be a fair-test experiment, not this).
- **Concepts considered:** Seed Flyer (chosen), Garden tycoon, Seed catapult, Tiny gardener walk-around, Plant detective cards.
- **Known gaps:** no mystery bonus game; dimming is a simplified model.

### Sprout Lab: the fair-test greenhouse (Leap Science, Plant Needs, 2026-12-25)
- **Educational objectives:** fair testing (change one thing), effects of soil, water and light on a bean plant, measuring, planning an investigation. Ages 7-8.
- **Genre / core loop:** predict, build the experiment, run time, measure, conclude.
- **Primary / secondary mechanics:** configuring three rigs until exactly one variable differs (including repairing a sabotaged pot); advancing days; counting measurement blocks; designing an own test.
- **Camera:** front view of a greenhouse bench; the student drives a helper robot between pots.
- **Art direction:** sunny low-poly greenhouse, terracotta pots, textured soils, dark box and shade roof as visible variables.
- **Controls:** arrows/WASD or pot buttons; taps to change settings; typing one word.
- **Distinctive innovations:** the experimental design itself is the puzzle; the fair-test lamp explains what is unfair.
- **Similarities:** fair-test bench idea appears in Heat Detective; here the student builds the set-up rather than reading a prepared one.
- **Do not repeat without transformation:** three-rig toggle bench with a fairness lamp.
- **Concepts considered:** Sprout Lab (chosen), Greenhouse tycoon, Rain-cloud pilot, Root-cam dig, Plant doctor.
- **Known gaps:** no mystery bonus game; heights are a simplified model.

### Tiny Sub: Mini-Submarine Habitat Voyage (Leap Science, Aquatic Habitats, 2026-12-25)
- **Educational objectives:** living and non-living things in salt water and wetlands; classify by where found; compare salt and fresh water; plan and build an aquatic habitat. Ages 7-8.
- **Genre / core loop:** side-on vehicle exploration: steer, get close, scan, decide living or not.
- **Primary / secondary mechanics:** free 2D piloting with sonar scan; classify; sort by water; constrained habitat builder that refuses creatures from the wrong water.
- **Camera:** side cross-section of the water; follows the sub on narrow screens.
- **Art direction:** storybook aquarium cross-section: sky, rippling surface, light rays, bubbles, seabed.
- **Controls:** arrows/Space, on-screen pad, tap the water, or "steer to" buttons.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** you drive the observer; the dive log builds itself into two columns.
- **Similarities:** XP/mission frame shared with the Leap family; builder step echoes World Shaper's diorama.
- **Do not repeat without transformation:** drive-up-and-scan collecting.
- **Concepts considered:** salinity slider estuary (too like World Shaper), jetty fishing net (chance, little observing), build-only aquarium (no exploring), boat photo safari (close to Squirrel Year), **Tiny Sub (chosen)**.
- **Known gaps:** simple shapes, no real photos; wetlands shown as fresh water, with a note that some are salty.

### Energy Copter: helicopter energy rescue (Leap Science, Energy, 2026-12-25)
- **Educational objectives:** increasing and decreasing light and heat; energy causes changes; kinds and everyday uses of energy. Ages 7-8.
- **Genre / core loop:** fly to a place, choose an amount or kind of energy, beam, watch the place change.
- **Primary / secondary mechanics:** level dial with solve-by-change (including turning energy down); matching kind of energy to a problem; typing.
- **Camera:** high follow view of a night town.
- **Art direction:** moonlit low-poly town, coloured pulse rings per energy kind, each place with its own visible reaction.
- **Controls:** arrows/WASD and space; buttons for everything.
- **Distinctive innovations:** first helicopter delivery; the world is changed remotely by dose and kind.
- **Similarities:** adding heat to watch changes relates to Pip's Heat Wand (there: particle states at one bench).
- **Do not repeat without transformation:** fly-to-site then pick a setting and apply.
- **Concepts considered:** Energy Copter (chosen), Power-grid tycoon, Sound-wave surfer, Kitchen chef, Shadow theatre.
- **Known gaps:** no mystery bonus game; energy transfer is not modelled.

### Weather Yard: Backyard Station and 3D Data Chart (Leap Science, Weather and Climate, 2026-12-25)
- **Educational objectives:** identify weather types; collect and chart data; draw conclusions; choose clothing and activities; define climate, describe the local one, compare with weather. Ages 7-8.
- **Genre / core loop:** observe instruments, record, watch data stack up, then use it.
- **Primary / secondary mechanics:** instrument reading that builds a physical chart; dress-up under constraints; time-lapse year per place; weather/climate sorting; free-text local climate.
- **Camera:** fixed front view of a backyard diorama.
- **Art direction:** toy garden with a house, thermometer, rain gauge, windsock and a child; sky and weather change live.
- **Controls:** buttons and one text box (keyboard and touch); works without WebGL.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** the data chart is an object in the world; the instruments are the evidence.
- **Similarities:** XP/mission frame shared with the Leap family; changing sky echoes World Shaper.
- **Do not repeat without transformation:** read-and-record loop; dress-up.
- **Concepts considered:** TV forecaster (mostly reading aloud), climate slider globe (too like World Shaper), umbrella-dodge arcade (little data), packing suitcase (narrow), **Weather Yard (chosen)**.
- **Known gaps:** scripted ten days; simple shapes; no real photos.

### Sky Machine: Hand-Cranked Sun, Earth and Moon (Leap Science, Patterns on Earth and Beyond, 2026-12-25)
- **Educational objectives:** Sun's path and why it seems to move; Earth and Sun model; Moon phases; seasonal weather, sunrise and sunset; quick versus slow Earth changes; preparedness. Ages 7-8.
- **Genre / core loop:** manipulate one sky variable by hand, watch the consequence from two viewpoints.
- **Primary / secondary mechanics:** time scrub; predict then test from space; drag-to-spin Earth with a self-marker; orbit the Moon to match a target phase; order phases; season switching; quick/slow sort; kit packing.
- **Camera:** fixed garden view and fixed space view.
- **Art direction:** toy garden under a changing sky, then a starry orrery with an inset "what you see" Moon.
- **Controls:** range inputs (keyboard and touch), drag to spin, buttons.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** the same moment seen from the ground and from space; match-the-phase by orbiting.
- **Similarities:** XP/mission frame shared with the Leap family; an older Sun and Seasons sim covers related content for older pupils.
- **Do not repeat without transformation:** orrery scrubbing.
- **Concepts considered:** night-sky telescope (mostly looking), shadow-puppet sundial (Sun only), rocket tour (too far from objectives), flip-book maker (little cause and effect), **Sky Machine (chosen)**.
- **Known gaps:** sizes and distances not to scale; sunrise times are examples; no real photos.

### Resource Railway: toy train resource chain (Leap Science, Resources Around Us, 2026-12-25)
- **Educational objectives:** natural resources in products; related jobs; renewable and nonrenewable; products and by-products. Ages 7-8.
- **Genre / core loop:** drive a train on a loop, load the right resource, deliver, then advance time and see what is replaced.
- **Primary / secondary mechanics:** route to source and haul back; take-and-jump-10-years stock piles; photo sorting; typing.
- **Camera / art direction:** high diorama view of a sunny toy railway with smoke and a visible wagon load.
- **Controls:** arrows/WASD and space; place buttons and a two-button throttle.
- **Distinctive innovations:** first rail vehicle; time jumps make renewability visible as piles that do or do not return.
- **Similarities:** vehicle-to-site flow relates to Energy Copter (there: free flight and beaming at sites).
- **Do not repeat without transformation:** drive-to-a-site then pick an action.
- **Concepts considered:** Resource Railway (chosen), factory conveyor, island-survival builder, recycling claw, market trader.
- **Known gaps:** no mystery bonus game; extraction harm is not modelled.

### Gadget Workshop: sort, diagnose and conserve (Leap Science, Resources and Technology, 2026-12-25)
- **Educational objectives:** natural vs human-made; products from living things; technology for purposes; computer parts; judging technology use; conservation. Ages 7-8.
- **Genre / core loop:** tinkering workshop with three corners; read a problem, act, see the room respond.
- **Primary / secondary mechanics:** diagnose what a computer is missing and plug it in; change habits and run a week on house meters; belt sorting; typing.
- **Camera / art direction:** indoor toy workshop, warm wood and teal wall, gentle orbit with arrow keys.
- **Controls:** buttons, arrows to turn, space for the big button, typing.
- **Distinctive innovations:** parts chosen from the symptom; side-by-side habit experiment on a cut-away house.
- **Similarities:** XP/mission frame shared with the Leap family; choose-a-button steps are common to earlier sims.
- **Do not repeat without transformation:** symptom-then-plug-in assembly.
- **Concepts considered:** Gadget Workshop (chosen), robot repair bay, recycling claw, eco-town tycoon, museum of inventions scavenger hunt.
- **Known gaps:** no mystery bonus game; meter numbers are illustrative.

### Splash Works: Water Bench (Leap Science, The Science of Water, 2026-12-25)
- **Educational objectives:** where water is found, water as a limited resource, freezing, melting, evaporation, volume in containers, properties of water, collecting and displaying data. Ages 7-8.
- **Genre / core loop:** hands-on bench: guess, do, count, compare.
- **Primary / secondary mechanics:** hold-to-pour cup counting; guess-then-reveal with 100 drops; temperature switching; capacity filling; tap-to-collect data that builds a 3D bucket chart.
- **Camera:** fixed bench, gentle sway.
- **Art direction:** bright tiled kitchen-lab bench, glass, water, steam, ice.
- **Controls:** buttons, hold or tap to pour, one slider.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** equal pours into unlike shapes; the chart is built bucket by bucket.
- **Similarities:** XP/mission frame shared with the Leap family.
- **Do not repeat without transformation:** hold-to-pour measuring.
- **Concepts considered:** droplet platformer journey (that is the water cycle, next topic), pipe puzzle (little measuring), ice-cream shop (states only), leak-fixing house hunt (saving only), **Splash Works (chosen)**.
- **Known gaps:** drop shares are approximate; cups are pretend units; bucket numbers are illustrative; no real photos.

### Bay Rescue: living bay, repurposing and poster (Leap Science, Caring for the Earth, 2026-12-25)
- **Educational objectives:** effects of pollution; reduce, reuse, recycle, compost; repurposing; sharing a conservation message. Ages 7-8.
- **Genre / core loop:** cause-and-effect ecosystem, then make something.
- **Primary / secondary mechanics:** trigger pollution and watch water and fish respond; tap litter in 3D and decide its fate; assemble a bird feeder; compose and save a poster.
- **Camera / art direction:** open sunny bay with a far shore, fish, factory smoke and a beach bench.
- **Controls:** tap litter or buttons, arrows to turn, space for the big button, typing.
- **Distinctive innovations:** the water and fish recover as litter leaves; the learner's poster is a downloadable product.
- **Similarities:** XP/mission frame and choose-a-button steps shared with the Leap family; part-by-part assembly echoes Gadget Workshop.
- **Do not repeat without transformation:** part-by-part assembly (used twice running).
- **Concepts considered:** Bay Rescue (chosen), litter boat (too close to Buddy Boat), city smog tycoon, compost worm farm (kept for Gardening), documentary photographer.
- **Known gaps:** no mystery bonus game; pollution effects are simplified.

### Valley Rain: Height-map Watershed (Leap Science, Bodies of Water, 2026-12-25)
- **Educational objectives:** water runs downhill, watersheds, water cycle steps and diagram, bodies of water, model of local water. Ages 7-8.
- **Genre / core loop:** predict, make rain, watch computed flow, change the land.
- **Primary / secondary mechanics:** raindrops follow steepest descent; slide the mountain ridge and watch the watershed colours change; step and then rebuild the cycle; model builder.
- **Camera:** high three-quarter view of a valley block.
- **Art direction:** toy relief map with tinted watersheds and two lakes.
- **Controls:** buttons, one slider, optional tap on land.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** the watershed is computed from the land, so moving the ridge really changes the outcome.
- **Similarities:** XP/mission frame shared with the Leap family.
- **Do not repeat without transformation:** ridge slider over a height map.
- **Concepts considered:** droplet platformer (tests reflexes, not watersheds), pipe puzzle (pipes are not land), cloud pilot (watching), sandbox digging (too fiddly for age 7), **Valley Rain (chosen)**.
- **Known gaps:** one simple two-valley shape; no soak-in or rivers carving; no real photos.

### Pollinator Patch: garden, compost and visitor counting (Leap Science, Gardening for the Earth, 2026-12-25)
- **Educational objectives:** pollinators and what feeds them; composting; watering, weeding, mulching, bee-safe pest care; counting and comparing. Ages 7-8.
- **Genre / core loop:** grow-a-garden: choose, watch it respond, measure.
- **Primary / secondary mechanics:** plant a bed that attracts flying visitors; feed a compost bin then fast-forward; four care days; count live visitors in three beds and compare.
- **Camera / art direction:** sunny fenced garden bed, animated bees and butterflies, open compost bin with worms.
- **Controls:** buttons, tap weeds, arrows to turn, typing.
- **Distinctive innovations:** the visitor count is read from the live scene, so the comparison is the learner's own data.
- **Similarities:** XP/mission frame and two-button choices shared with the Leap family.
- **Do not repeat without transformation:** sort-into-a-bin (used in Gadget Workshop, Bay Rescue and here).
- **Concepts considered:** Pollinator Patch (chosen), bee flight game (close to the earlier bee sim), worm tunnel maze, seed-shop tycoon, garden time-lapse diary.
- **Known gaps:** no mystery bonus game; visitor numbers are fixed by the model, not random.

### Critter Island: Build, Adapt, Protect (Leap Science, How Animals Adapt, 2026-12-25)
- **Educational objectives:** adaptations, changing environments, extinction, extinct versus living, basic needs, endangered animals and how scientists study them. Ages 7-8.
- **Genre / core loop:** choose, test against the world, see the population respond.
- **Primary / secondary mechanics:** design-a-critter with a changing island; compare two 3D models; restore a missing need; camera-trap timing and reading a count.
- **Camera:** fixed island view per mission.
- **Art direction:** toy island with chunky animals, three climates.
- **Controls:** buttons only.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** the herd grows or shrinks with how well the features fit.
- **Similarities:** XP/mission frame shared with the Leap family; habitat needs appear in an earlier habitats sim.
- **Do not repeat without transformation:** pick-three-features against a climate.
- **Concepts considered:** predator chase (teaches speed only), fossil brushing game (extinction only), nature reserve tycoon (too much management), photo safari (watching), **Critter Island (chosen)**.
- **Known gaps:** one right answer per climate is a simplification; models are toy shapes; turtle numbers are invented; no real photos.

### Year Voyage: four-island review and bridge load test (Leap Science, Review the Year, 2026-12-26)
- **Educational objectives:** food chains, life cycles, fast and slow land changes, precipitation, ramp height and distance, engineering design process. Ages 7-8.
- **Genre / core loop:** sail between islands; final island is design, load-test, improve.
- **Primary / secondary mechanics:** build a chain; watch changes; predict and measure a rolling car; choose material and posts then add crates until the bridge gives way.
- **Camera / art direction:** open sea with four round islands, camera sails sideways between them.
- **Controls:** buttons, arrows to turn, space for the big button, typing.
- **Distinctive innovations:** load testing with a visible sag and collapse, then redesign; the learner's own test log.
- **Similarities:** XP/mission frame and choose-a-button steps shared with the Leap family.
- **Do not repeat without transformation:** the four-mission island review.
- **Concepts considered:** Year Voyage (chosen), memory museum, board-game race, time-capsule scrapbook, rescue mission relay.
- **Known gaps:** no mystery bonus game; review covers a sample of the year, not every topic; bridge strengths are made-up model values.

### Animal Games: Test, Scan, Sort (Leap Science, Animal Differences, 2026-12-26)
- **Educational objectives:** characteristics (strength, stamina, gentleness), vertebrates and invertebrates, warm and cold blood, classification. Ages 7-8.
- **Core loop:** choose or predict, run or scan, see the evidence, classify.
- **Mechanics:** pick a winner and watch it compete; predict then X-ray; heat-camera reading; multi-select group building with counted feedback.
- **Camera:** fixed sports-ground view; dark booth for the scans.
- **Controls:** buttons only.
- **Progression:** XP, ranks, four missions, finish card.
- **Distinctive innovations:** the scene turns into an X-ray that shows the backbone.
- **Similarities:** the heat-camera look repeats Cocoa Cabin's thermal vision; vertebrate and cold-blooded sorting also appear in earlier sims; XP/mission frame shared with the Leap family.
- **Do not repeat without transformation:** heat-camera toggle; yes/no prediction before a scan.
- **Concepts considered:** animal obstacle course (control, little classification), zoo builder (management), guess-who card game (reading heavy), creature scanner safari (too close to a rover quest), **Animal Games (chosen)**.
- **Known gaps:** bones and heat colours are simplified diagrams; "gentle" varies between individual animals; toy models, no real photos.

### Cell Voyager: Keep the City Running (US JH Life Science 6, Discovering the Cell, 2026-12-26)
- **Educational objectives:** organelle jobs, energy supply in a cell, DNA copying before division. Ages 11-14.
- **Core loop:** run a living production chain in one plant cell and grow a colony.
- **Mechanics:** light to sugar to energy; nucleus instructions to ribosome protein; copy DNA then divide. Day and night cycle.
- **Camera / art direction:** top-down glowing cutaway of one cell.
- **Controls:** six buttons or number keys 1-6.
- **Distinctive innovations:** the biology is the dependency graph; dividing without copying DNA is refused.
- **Similarities:** resource-loop family (Lumber Orders tycoon).
- **Do not repeat without transformation:** press-to-convert resource chain inside a cell.
- **Concepts considered:** Keep the City Running (chosen), organelle delivery maze, virus defence, chromosome tug-apart timing, cell memory pairs.
- **Known gaps:** resource numbers are invented; one cell type only; no sound.

### Honey Valley: Run a Bee Business, plus Waggle Dance (US JH Life Science 6, Intro to the Course, 2026-12-28)
- **Educational objectives:** honeycomb, safe beekeeping, harvest and extraction, pollination, competition for limited flower food, nature positive practice, profit, wages, family budget, savings. Ages 11-14.
- **Genre / core loop:** run a small rural business; test the valley, sell the honey, balance people, money and nature.
- **Primary / secondary mechanics:** fair-test ecosystem economy (hives, flowers, nest sites sharing one food supply); hands-on inspection, spin, strain and pour; price-and-sell stall; family accounts. Bonus: read a honey bee waggle dance (angle from the sun, duration = distance) and fly the route.
- **Camera / art direction:** warm toy-diorama farm in five worlds with orbit camera; gold-and-bark dark panel.
- **Controls:** buttons and sliders, arrow keys orbit, keyboard operable.
- **Progression:** five sustainability goals at year end; dance score and best.
- **Distinctive innovations:** more hives lowers honey per hive and wild bees; the waggle dance itself is the control code.
- **Similarities:** season-slider economy is related to Greenhouse Tycoon; stall selling echoes Greenhouse farm shop and Orchard Market; bee flight appears in the Leap bee sims.
- **Do not repeat without transformation:** sell-from-a-stall with a price slider; decode-and-fly.
- **Concepts considered:** Valley business (chosen), first-person hive inspector (narrow), stall negotiation (seen), extraction assembly line (narrow), waggle navigator (kept as bonus).
- **Known gaps:** ecology and money numbers are model values; one season per run; bees are simplified shapes.

### Pedal Power, Turbine Keeper, Cable Connect (Lower Secondary Stage 2 Physics, Lessons 7-9, 2026-12-29)
- **What they are:** three small 90-second canvas practice games on the shared lab-kit, not hero games.
- **Mechanics:** two-pedal timing that keeps a lamp lit; holding boiler pressure in a moving band with stoke and valve; rotating tiles to route a cable.
- **Controls:** keyboard and tap; mute button; no lives.
- **Similarities:** pedal timing is close to the timing catches (Pulse Catcher, spot-stop); tile rotation is a classic pipe puzzle.
- **Do not repeat without transformation:** timing-window catch; hold-the-needle balancing; pipe rotation.
- **Known gaps:** flat 2D art; learning link is light in the tile puzzle.

## Nature Positive (2026-12-30) - Discovery Lab Case Study
- **Genre:** restorative town-building campaign (economy + community + ecology), 50 years, about 2 hours.
- **Mechanic:** place buildings and land-care zones on a parcel ecology; all three outcomes must hold together against a Year 0 baseline; field work (river kick sample, water survey, seed walk, camera trap) and council dilemmas.
- **Camera:** three-quarter strategy view with pan, rotate, zoom (chosen from Diego's reference images).
- **Visual style:** warm low-poly diorama river valley, instanced vegetation, living water.
- **Progression/HUD:** five chapters, decade reviews, field guide, three outcome meters, parchment-and-wood HUD.
- **Similar to:** Greenhouse Tycoon and Selective Breeding Ranch (business sims), Play Lab's separate Nature Positive game (not reused).
- **Do not repeat:** isometric valley town-builder with three meters; council-card dilemmas as the main event system.

## Spanish 1 Unit 2: Mexico City walk (2026-12-30)
- **Games:** Balloon Chase (Blue House Gate), Paint the Mural (Paint Studio), Guess Who walk (Portrait Gallery), line-up deduction (Who Took the Sketch?).
- **Genre / mechanic:** third-person walking in one Mexico City street; the Spanish heard or read decides where to walk and what changes in the world (balloon caught, wall painted, person found, suspect named).
- **Camera / art direction:** chase camera behind a character; colourful houses, jacarandas, papel picado, volcano; shared `engine/spanish/mexico.js`.
- **Similar to:** Unit 1 Spanish labs (station missions on the shared kit); hidden-object hunts (find-the-person).
- **Do not repeat without transformation:** run-to-the-colour balloons; order-paints-a-wall; clue-then-walk-to-the-person. Unit 3 needs a different world and different verbs.

## Greenhouse Shift (US JH Life Science 7, 2026-12-30) - simulation-only
- **Genre / mechanic:** walk-in Victorian glasshouse; set light and water timers, run seven days, count leaves through a lens, break an "every" claim with a counterexample on a dot plot.
- **Camera / art direction:** orbit with station presets; terracotta, iron arches, brass lantern, lush borders, brass timer dials, 24-bulb hour arcs.
- **Progression:** notebook, fair trial, leaf lens, evidence stamp; roof shutters open for the finale.
- **Similar to:** Greenhouse Tycoon (glasshouse setting only; different verbs), Controlled-variable labs (Mission Blue Planet).
- **Do not repeat without transformation:** tap-each-leaf lens count; counterexample picking on a dot plot.

## The Evidence Detective: Wildlife Garden Photojournalist (US JH Life Science 7 revision hub, 2026-12-30)
- **Genre / mechanic:** first-person walking and photography; five over-strong headlines ("every", "always", "never", "only"); frame the one counterexample, then rewrite the headline to what the picture shows.
- **Camera / art direction:** first person at eye height in a sunny fenced garden (sunflower bed, snail path, shady corner, rose bush, bird feeder, butterflies, clouds); captured photos pinned in a notebook.
- **Progression/HUD:** one headline at a time with a direction arrow and distance, white viewfinder frame, notebook, badge. No lives or timer.
- **Similar to:** Greenhouse Shift (same idea of breaking an "every" claim, there by picking a dot on a plot); hidden-object hunts.
- **Do not repeat without transformation:** photograph-the-counterexample; headline repair by three choices.

## FocusBeat Evidence Desk (US JH Life Science 7, 2026-12-30) - full Lab
- **Genre / mechanic:** editor at a radio desk; lift faders to align paired records, pin scores, cut and restore a chart axis, set test order for a balanced re-run, assemble a fair headline. Bonus "Broadcast Delay": bleep overclaims before they reach ON AIR, let fair lines through.
- **Camera / art direction:** night studio with city window and harbour lights, walnut mixing desk, spinning vinyl records, reel-to-reel, engineer who nods to the beat; camera moves to each work station.
- **Progression/HUD:** five locked rooms that can be revisited, six mission chips, newsroom ranks.
- **Similar to:** Greenhouse Shift and Evidence Detective (breaking an "every" claim), Ranch ad studio (writing an advert).
- **Do not repeat without transformation:** bleep-before-broadcast timing; headline assembled from three slots; baseline-drag as the chart trick.

## Leaf Mender (US JH Life Science 7 revision hub, Cells, 2026-12-30)
- **Educational objectives:** turgor needs water; salty water draws water out (osmosis); a cell copies its DNA before dividing; new cells come from neighbouring cells.
- **Genre / loop:** cooperative repair management. Open two of three veins to keep edge cells firm, then copy DNA and divide one into a gap.
- **Camera / art:** angled top-down 3D leaf of hexagonal cells with nuclei, glowing veins and water motes; cells swell, yellow and brown with water content.
- **Controls:** keys 1-3, arrows, C, Space, buttons and cell taps; two players can take one job each. 2D fallback without WebGL.
- **Progression:** 12 gaps, personal best time; no lives, no failure.
- **Distinctive:** two interdependent jobs; a vein turns salty now and then; division is refused until DNA is copied.
- **Similarities:** timed personal best like other sims; hex board is new to the portfolio.
- **Do not repeat without transformation:** gate-the-resource plus grow-into-gaps on a tile board.
- **Concepts considered:** Leaf Mender (chosen: the brief asked for water plus timed replacement and it teaches both), Cell Courier through a membrane (weaker teaching), Turgor Tower balance build (physics over biology), microscope photo safari (too close to the Evidence Detective), greenhouse shift (already a Lab).


## Orchard Orchestra (US JH Life Science 7 revision hub, Plants, 2026-12-30)
- **Educational objectives:** where light, carbon dioxide, water, oxygen and sugar go in a plant; matter lines against energy lines; matter is reused while energy arrives once and spreads away.
- **Genre / loop:** music building by routing. Pick a cargo card, choose a solid (matter) or dashed (energy) line, pick the destination; each correct route adds an instrument layer. Four movements: leaf, delivery, night shift in a root, the cyclist.
- **Camera / art:** orbitable 3D orchard island with sun, air, leaf, fruit, trunk, root, mitochondrion and rider; solid tubes and dashed energy arcs with travelling dots.
- **Controls:** buttons or taps on the 3D objects; synthesised music with its own mute; visual beat so sound is optional. 2D fallback without WebGL.
- **Progression:** four movements and a finished concert; no lives, no timer.
- **Distinctive:** the reward is a piece of music whose parts are the student's own correct routes.
- **Similarities:** pick-and-place routing resembles other hub games; the layered music and two line types are new to the portfolio.
- **Do not repeat without transformation:** card, line type, destination routing with layered music.
- **Concepts considered:** Orchard Orchestra (chosen: the brief asked for it and routing is the learning), seed-to-sequoia growth builder, greenhouse budget manager (already in lesson 6), stomata day-and-night rhythm catch, xylem and phloem pipe puzzle.

## Lens Station (US JH Life Science 7, 2026-12-31) - simulation-only
- **Educational objectives:** microscope routine (low power, centre, focus, then raise power); observation versus model; wall and chloroplasts across cells; scale bar measurement; identify a specimen with evidence.
- **Genre / loop:** field station with a real instrument. Centre and focus a marked cell (a lost cell zooms you back out), trace a wall, mark chloroplasts, compare, lay scale bars, then restore a six-frame gallery by name and supporting evidence.
- **Camera / art:** daylight 3D station on stilts over a fjord (snow mountains, sea, red boat, birds), researcher who walks to each bench and cheers, detailed microscope whose nosepiece and knobs move; circular eyepiece with real micrographs.
- **Controls:** drag, arrows, plus and minus, buttons; 2D microscope and high-contrast switches.
- **Progression:** five missions, gallery frames light up; no lives, no timer.
- **Distinctive:** the field of view genuinely shrinks with power; evidence is required as well as the name.
- **Similarities:** microscope focusing also appears in Tissue Clinic; walking researcher as in other lab-kit Labs.
- **Do not repeat without transformation:** centre-focus-zoom with loss, or a name-plus-evidence gallery.

## Echo Foundry (US JH Life Science 7 revision hub, Biodiversity, 2027-01-02)
- **Educational objectives:** structure copied from living things changes stiffness; rib or fold direction and depth matter; a material budget forces trade-offs; test against a stated load.
- **Genre / loop:** tune-and-build by sound. Choose rib direction, number and depth for a harbour roof, ping it (pitch and ripples reveal stiffness), load it; each roof that holds adds an instrument to a harbour concert.
- **Camera / art:** 3D night harbour with plank quay, lamps, lit houses, sea and stars; the paper roof visibly sags, pools rain or rings.
- **Controls:** buttons and keyboard; synthesised sound with its own mute; pitch and sag also shown as text. Fallback without WebGL.
- **Progression:** five roofs of growing span and load, then a full concert; no lives, no timer.
- **Distinctive:** the student hears stiffness before seeing it fail, then spends a limited paper budget.
- **Similarities:** the layered concert reward echoes Orchard Orchestra; here the sound is also the measuring tool.
- **Do not repeat without transformation:** ping-to-measure then load a folded roof.
- **Concepts considered:** Echo Foundry (chosen: the brief asked for it and the structure is the learning), shoreline survival breeder, DNA tree detective dive, gecko wall climber, bridge engineering tycoon.

## Surface Studio (US JH Life Science 7 revision hub, Nutrition and Digestion, 2027-01-02)
- **Educational objectives:** surface area helps absorption only when the flow can reach it; a fixed space holds more lining by folding, but folding creates no material; transport sites and supply can each be the limit.
- **Genre / loop:** fit-and-fold engineering. Choose a strip length, fold it into a fixed 12 cm channel, place transfer sites on it by tapping, open the flow and collect light as singles cross.
- **Camera / art:** 3D glass channel in plum and mint, pink folded ribbon over a blood vessel, gold sugar drops, green sites that light when reached and stay grey when the gap is too narrow.
- **Controls:** buttons, keyboard and tap on the lining; synthesised sound with mute; all readings as text. Fallback without WebGL.
- **Progression:** five channels (more lining, thick flow, limited supply, limited sites, low ceiling); no lives, no timer.
- **Distinctive:** over-folding visibly blocks the gaps, so more area can collect less.
- **Similarities:** Echo Foundry (previous hub) also tunes folds on a structure; here the fold controls reach and capacity, not stiffness, and sites are placed by hand.
- **Do not repeat without transformation:** fold-a-strip-into-a-channel with placed transport points. The next hub game should not be about folding.
- **Concepts considered:** Surface Studio (chosen: the brief asked for it and the geometry is the learning), enzyme shape-matching assembly line, duct delivery routing puzzle, capillary courier race, metabolism city builder.

## Market Stalls (Spanish 1, Unit 3 bridge, 2027-01-02) - simulation-only
- **Educational objectives:** numbers 0 to 10, hay, ¿cuántos/cuántas?, spoken orders; colours and plurals again.
- **Genre / loop:** harbour market. Drop fruit into a crate, pack by ear, walk stalls and answer how many, load a ferry from spoken orders and cast off, set up an own stall.
- **Camera / art:** 3D Old San Juan quay: pastel houses with balconies, fort, moving sea, palms, gulls, bunting; real 3D fruit; walking character.
- **Controls:** buttons, arrows/WASD, on-picture pad. Fallback without WebGL.
- **Progression:** four missions, adaptive levels, streak; no clock, no fail state.
- **Distinctive:** quantity is handled, not picked: the boat sits lower with each fruit and only the exact load sails.
- **Similarities:** walking between stations as in the other Spanish Labs.
- **Do not repeat without transformation:** load an exact count and kind onto a vehicle from a spoken order.

## Signal Quartet (US JH Life Science 7 revision hub, Human Body as an Integrated System, 2027-01-02)
- **Educational objectives:** nerve, blood and cooling routes are different paths with their own order; systems act together to bring the body back to steady.
- **Genre / loop:** route wiring that drives a band. Pick a silent player, tap the stops of their route in order (two stops are decoys); each repaired route brings that player in and lowers the concert tempo.
- **Camera / art:** 3D open-air stage at dusk with four colour-coded musicians, arch of lights and a bobbing crowd.
- **Controls:** buttons, keyboard and tap on a musician; rising synth notes with mute; tempo and parts always written. Fallback without WebGL.
- **Progression:** three songs of four routes (sound check, main set, encore); no lives, no timer.
- **Distinctive:** the reward is audible and visible ensemble state, not a score.
- **Similarities:** ordering by tapping is used inside the lessons; Echo Foundry and Surface Studio are tune-a-structure games.
- **Do not repeat without transformation:** four-character band that joins as ordered routes are completed.
- **Concepts considered:** Signal Quartet (chosen: the brief asked for it and it makes systems working together audible), relay courier run through the body, air-sac expansion builder, reflex-versus-choice reaction arena, kidney control-room tycoon.

## Lower Secondary 2, Lessons 12 to 17 bonus games (2027-01-02)
- **Race to the Egg** (Breeding Centre): steer a swimmer up and down around mucus to reach the egg; short arcade dodge.
- **Placenta Gate** (Antenatal Lab): sort each particle left or right (to the baby or away from it); two-way timed sorter.
- **Name That Salt** (Salt Factory): read two reactants, pick the salt with 1, 2 or 3; timed choice round.
- **Similarities:** all three use the shared `miniGame` shell in `engine/lab-kit.js`; Placenta Gate and Name That Salt are sorting/choice rounds.
- **Do not repeat without transformation:** none of these three loops in the next Labs of this course.
