# Project Brief: Interactive Learning Simulation Hub

**Save this file as `CLAUDE.md` in the root of the GitHub repository.** Claude Code reads `CLAUDE.md` automatically at the start of every session in that repo, so this becomes the persistent project memory — you won't need to re-explain the architecture each time.

---

## Game and simulation standard (Diego, 2026-12-27)
Every simulation and game here must feel like a 2027 console game: immersive 3D, never basic or old-fashioned graphics, learning by playing. Read `C:\Users\dugue\Documents\Claude\play-lab\docs\DIEGO-STANDARDS.md` before designing or changing one. It beats older rules here on look and feel.

## 0. GitHub access

I have full access to my GitHub account and am giving you full access to build and push to the repository for this project.

Before doing anything else, check what you actually have access to (git configured, repo cloned or created, push permissions, GitHub Pages enabled). If anything is missing — repo doesn't exist yet, no push access, no GitHub CLI/git auth configured — **stop and tell me exactly what you need from me** (e.g. "create an empty repo called X and give me the URL," "run `gh auth login`," "add me as a collaborator"). Don't guess or work around missing access silently.

**Standing authorization — always commit and push (confirmed 2026-09-07).** Once I give you an instruction — a new simulation, an amendment, a fix — design it, build it, verify it, commit it, and push it to `main` yourself. Do not stop to ask whether you should push; that permission is already given, for every session, not just this one. I'd rather have a live MVP than a polished thing sitting uncommitted. The only reason to stop before pushing is a genuine access problem (see above) or a destructive/irreversible action outside normal content work (e.g. force-push, rewriting history, deleting a branch) — those still need to be flagged.

**Standing authorization - also publish to morehumaned.com (confirmed 2026-10-19).** Discovery Lab is
served at https://morehumaned.com/discovery-lab/ (a copy living in `EducaDUG/morehumaned-site` under
`discovery-lab/`; the old educadug.github.io URL still works). After every push to `main` of this repo -
new simulation, amendment or fix - run `bash tools/sync-to-morehumaned.sh`, which copies the committed
tree there and pushes straight to that repo's `main` (no PR, no merge click; Diego explicitly overrides
that repo's "PR only" rule for the `discovery-lab/` folder). Then give Diego the **morehumaned.com**
link, not the github.io one. Never touch the rest of `morehumaned-site` (his main MoreHuman Ed pages)
without being asked. morehumaned.com was added to Firebase Authorized domains and the Google OAuth client's JavaScript
origins on 2026-10-19, so the hidden admin page is authorised there.

---

## 1. What this is

A free, GitHub Pages–hosted website of interactive learning simulations for my students (1:1 online tutoring, primary through secondary, covering Biology, Spanish, and other subjects/pathways over time — including A Level/Edexcel IAL and US Diploma pathways).

Each simulation is a self-contained, gamified, visually polished interactive activity that turns a slide or a topic into hands-on practice, paired with a short built-in assessment that produces marking-ready evidence for me. Students navigate the site by subject → module → simulation. I will keep adding simulations over time, one at a time, usually starting from a PowerPoint slide or a short instruction I give you.

---

## 2. Site architecture

```
repo-root/
├── CLAUDE.md                     ← this file
├── index.html                    ← pathway/subject tiles (home)
├── engine/                       ← shared code, touched rarely
│   ├── style.css                 ← shared design system (see Section 4)
│   ├── engine.js                 ← question-type renderer, auto-marking, evidence export
│   ├── accessibility.js          ← accessibility panel (see Section 6)
│   └── pdf-lib/                  ← client-side PDF generation library (vendored or CDN)
├── data/
│   └── subjects.json             ← single source of truth for site navigation (see below)
├── us-pathway/
│   └── environmental-science/
│       ├── index.html            ← module tiles
│       └── module-1-introduction/
│           ├── index.html        ← simulation tiles (incl. "coming soon" placeholders)
│           ├── sim-1-ph-investigation/
│           │   ├── activity.html     ← the simulation + Investigation Record page
│           │   └── config.json       ← this activity's questions, rubric, marking instructions
│           └── ...
├── a-level/
│   ├── biology/
│   └── ...
└── spanish/
    └── ...
```

**Content vs. engine — this is the core architectural rule.** The engine (shared CSS/JS: rendering question types, auto-marking, generating the PDF/JSON evidence, the accessibility panel) is built once and rarely touched again. Every activity's actual content — its questions, rubric, marking instructions, simulation-specific logic — lives in that activity's own folder. When I ask for a change to one simulation, only that simulation's files should need editing. This keeps changes fast and low-risk as the library grows to dozens of activities.

**`data/subjects.json`** drives all navigation (home page, subject pages, module pages). It lists every pathway/subject/module/simulation with a status of `live` or `coming-soon`. Adding a new simulation to the site means adding one entry here plus the activity's own folder — the navigation UI never needs manual edits.

---

## 3. The Interactive Learning Package — the standard every activity must meet

Every simulation is not a standalone game — it's a full package. This is the fixed sequence every activity follows:

**Orient → Predict → Investigate → Record → Explain → Apply → Knowledge Check → Generate Learning Evidence**

- **Orient**: a short mission statement, not a wall of instructions ("Your task is to identify unknown substances using their pH.")
- **Predict**: one prediction question before the student touches the simulation.
- **Investigate**: the actual interactive simulation/game.
- **Record**: results from the simulation auto-populate into an "Investigation Record" (never call it a "worksheet") — the student doesn't retype data the simulation already generated.
- **Explain**: 1 short-answer question interpreting the pattern observed.
- **Apply**: 1 question applying the concept to a new/unfamiliar context.
- **Knowledge Check**: 3–5 auto-marked questions (multiple choice, numeric, classification, matching, ordering — whatever objectively grades itself).
- **Generate Learning Evidence**: one button that produces both exports (see Section 5).

**Question limits**: no more than 5–7 questions total per activity. No more than 2 constructed-response (written) questions requiring judgement — everything else must be auto-markable. The goal: most of my post-lesson processing per activity takes under a minute.

**Real-life connection**: every activity must connect the concept to something in the student's everyday life or surroundings — not just abstract content. Build this into the mission framing or the Apply question.

**Always different**: don't reuse the same simulation mechanic repeatedly within a subject/module. Track what mechanic types have already been used (quadrat sampling, dichotomous key, titration, population graphing, timeline builder, matching/sorting, branching scenario, mini physics-engine game, etc.) and vary them. If I don't specify a mechanic when I send you a new topic, pick one that hasn't been used yet in that module.

**Built from minimal input**: I'll typically give you a PowerPoint slide (screenshot or file), a topic name, or a short instruction. From that alone, design the mission, the mechanic, the questions, and the real-life hook — don't wait for me to spec every detail.

---

## 4. Visual and interaction design — this must look world-class

This is not optional polish — it's core to the brief. The bar: **someone should be visibly impressed within 5 seconds of seeing it.**

Explicitly avoid the "generic AI-generated web app" look: no default Bootstrap cards, no cliché purple-to-blue gradient hero sections, no emoji standing in for real icons, no generic centered-card-on-white-background layouts, no overuse of one default font (e.g. Inter) with no personality.

**Amendment — the banned-pattern list above is relaxed site-wide; bold, vivid, high-energy visual
styles are explicitly welcome (agreed 2026-09-21).** Diego pointed to
`https://mrguevaracga.github.io/PreIG-1-Science-Matter/` (a study guide he built previously) as a
look he likes: a dark gradient hero, saturated multi-colour stat badges, a sticky pill-style quick
nav, and bold gradient-text headlines — after finding the site's existing "field notebook" system
boring. That example uses several of the patterns the paragraph above bans. Going forward,
**for all future work, not just the page that prompted this**:

- A gradient hero, saturated/vivid accent colours, pill-shaped badges and a punchier "exam-prep
  dashboard" energy are all acceptable and encouraged where they suit the topic — this is no longer
  a banned "AI-generated" look, it is a valid deliberate style to reach for.
- Emoji as icons are no longer banned outright. Still **prefer a real drawn SVG icon over a bare
  emoji glyph where practical** — this is a practical rendering-consistency preference (emoji
  glyphs render differently across student devices/OSes/fonts), not an aesthetic ban — but reaching
  for an emoji deliberately and consistently is fine.
- What still applies, unchanged: build a genuine, deliberate design system per subject rather than
  reaching for a generic default template (still true whether the palette is muted or vivid), and
  avoid one flat, personality-free font doing all the work.
- The rest of this section (§4) — 3D where it adds value, motion/feedback, gamification, the
  interactivity-density and real-photo amendments below — is unaffected; this amendment only
  relaxes the specific banned-pattern list in the paragraph immediately above.

Instead:
- Build a genuine **design system** in `engine/style.css`: a deliberate color palette and typography pairing per subject area (e.g. Biology: organic greens/earth tones; Chemistry: vivid lab-glass colors; Physics: deep technical blues; Spanish: warm Mediterranean tones). Subjects should feel visually distinct from each other while sharing the same underlying UI patterns (buttons, cards, progress indicators) for consistency.
- Use **real custom graphics** — SVG illustrations, canvas drawing, or CSS/3D — not stock icon sets alone.
- Use **3D elements where they add value**: CSS 3D transforms or a lightweight library (e.g. Three.js via CDN) for things like rotating molecules, a 3D lab bench, a terrain/ecosystem you can orbit, or physics objects that actually move. Not every activity needs 3D — use judgement: some topics call for a "serious virtual lab" feel (precise, clean, instrument-like), others call for a "video game" feel (playful, kinetic, reward-driven). Match the tone to the content and the age group.
- Use **motion and feedback**: micro-animations on correct/incorrect answers, satisfying transitions between stages, visible progress (e.g. a progress bar across Orient→...→Evidence), not static form-fill silence.
- **Adjust tone by age band**: primary-age activities should read as playful and colorful with simpler language and shorter text; secondary/A-Level/Diploma activities can be more visually "serious instrument" in style with denser content, while still avoiding a dull, form-like feel.
- **Gamification**: points, streaks, a sense of progress/completion, small celebratory moments on finishing — appropriate to age group, never so heavy it distracts from the learning goal.

**Amendment — interactivity density, not prose density (confirmed 2026-09-07).** Diego flagged that an activity had "more text than interactive activities" and that Investigate's clicks silently did nothing on real input. Two standing rules from this:

- **Every stage should be doing, not reading.** Where a stage would otherwise be a block of text, turn it into an interactive moment instead — a tap-to-reveal hotspot diagram rather than a definitions list, a click-to-match labelling game rather than a paragraph of facts, a 2-option quick-check rather than a passive fact toast. Spread labelling, matching, and small quizzes *throughout* the simulation (Orient and Investigate both), not concentrated only in the Knowledge Check at the end. A wall of prose anywhere in the activity is a design miss, not a style choice.
- **Real images, not just text, for anything meant to be learned visually.** Used as actual teaching/labelling images — hotspots on a diagram, tap-to-match against a picture — not a bullet list of names and definitions.

  **Amendment — prefer a real photo over an SVG illustration (confirmed 2026-09-07).** When the subject is a real, photographable object (a computer, a plant, a rock sample), source an actual photo rather than drawing one — Diego's words: "to make the experience more real." Search Wikimedia Commons for a CC0 or CC-BY/CC-BY-SA licensed photo, **open the file's own page and verify the license yourself** before using it, download and vendor it into the activity's own folder (`photos/`, resized to a few hundred KB, same treatment as thumbnails — never hotlinked, per the no-CDN rule), and show a visible on-page credit line crediting the photographer with a link to the license (required by CC-BY/CC-BY-SA). If a real photo can't clearly show a part (e.g. a CPU is always hidden under its cooler once installed), don't fake it — place the hotspot on what's actually visible in the photo and say so honestly in the reveal text; that honesty is itself a good teaching moment. SVG illustration remains the right tool for anything that isn't a photographable real object — an abstract concept, a cutaway/cross-section, a process diagram.
- **Test click/tap interactions with real single clicks, not just synthetic events, before calling an Investigate stage done.** A pointer-vs-camera-drag heuristic that trips on the first sub-pixel of movement will pass a scripted zero-movement test and then fail for every real user, since a genuine tap or trackpad click always carries a little jitter. Any canvas that both orbits on drag *and* picks on click needs: touch-action:none on the canvas, a cumulative-travel threshold (not a boolean flagged by the first pointermove) to tell a tap from a drag, and the actual pick done off the native "click" event rather than hand-rolled off pointerup.

**Amendment — every simulation needs at least one real-photo labelling activity, image-first over text-first, and feedback must be visible without scrolling (confirmed 2026-09-08).** Diego, after the fixes above shipped: "have one of these labeling activities at some point using a real image" in every simulation going forward — not just this one — "so that we can relate the content more to real life." He also said images should aid *explanations* generally, not only labelling, and repeated that there is still too much text. Two more things surfaced by testing:

- **Every simulation gets at least one real-photo-based labelling/hotspot activity**, sourced and credited per the rule above. Beyond labelling, prefer a real photo over a paragraph anywhere a photo would make an explanation concrete — a close-up next to a definition, a real specimen/object next to a question — not just in Orient/Investigate.
- **A click that does the "wrong" thing must still visibly react, immediately, inside the current viewport — not just via a caption or toast that may render below the fold.** What Diego reported as "the Investigate functionality is not activated, nothing happens" was tapping a numbered hotspot before selecting a part first: the click *was* registering, but the only feedback was a quiet caption below the picture — invisible without scrolling, so it read as completely broken. Every click path (not just the success path) needs an in-place reaction at the point of interaction — a shake/pulse on the thing tapped, not only a message elsewhere on the page.
- **Verify hotspot coordinates by rendering a debug overlay and looking at it, not just by trusting the fraction math.** Diego flagged the "case" hotspot on the ATX photo landed on an arbitrary, unrecognisable patch of interior case wall. Pixel-accurate isn't the same as pedagogically clear: a hotspot must land on something a student would actually recognise as that labelled part (an edge, a screw, a distinctive feature) — for a whole-object label like "case" on a photo of its open interior, that means the visible outer frame/rim, not a random unobstructed patch.

**Amendment — every simulation needs a genuine bonus arcade round with real 3D dynamic effects (agreed 2026-09-16).** Diego: the site was missing "a bit of a video game to play," calling for "3D dynamic effects, a bit of an arcade or modern videogame" as **a norm in all simulations**, not a one-off. This is additive — it never replaces or gates the Interactive Learning Package in Section 3; it sits alongside it.

- **Shared implementation: `engine/arcade.js`.** Built once, like `accessibility.js`/`i18n.js`, so a new activity plugs in its own items/lanes instead of hand-rolling a 3D game each time. It exports `renderArcadeLaunch()` (an optional, always-skippable launch card) and `mountArcadeRush()` (the game: real items — reuse the activity's own real photos where it has them — fly down a 3D tunnel toward a strike ring; the student taps one of up to five colour-coded lane buttons, or presses number keys 1-9, before it arrives). See `sim-five-kingdoms-sorter` for the reference integration (a "Kingdom Rush" bonus round using the same eight specimen photos as the main sort).
- **Bonus, never mandatory.** No lives, no fail state, no hard gate — CLAUDE.md §6 already requires no interaction that penalises a student for taking their time, and a twitch-reflex game would violate that outright. A late or wrong answer just resets the streak and moves to the next item; the round always ends in a score/accuracy/best-streak recap, never a "you failed." The launch card always offers "Play" and "Skip" side by side, and the round contributes no marks — it exists for delight and reinforcement, not assessment (the careful diagnostic Investigate stage is what's graded).
- **Real 3D via vendored Three.js, with an automatic non-WebGL fallback.** `mountArcadeRush` loads `engine/vendor/three.min.js` itself; if that fails or WebGL is unavailable it falls back to a calm DOM/CSS version of the same scored, timed game — the bonus round is never a dead end on a locked-down school device.
- **A full round runs close to two minutes of real play, always (amendment, agreed 2026-09-17).** Diego, after playtesting: "there is no videogame to play... a 3D videogame, arcade videogame or similar, for 2 minutes whilst practising content. Always, in this one and in others too." A round that a confident student blitzes through in seconds reads as no game at all. `mountArcadeRush` therefore always waits out an item's scheduled flight time before spawning the next one — tapping the answer instantly still triggers the reaction (particle burst, lane flash, streak) immediately, but the item's remaining scheduled flight is what actually gates the next spawn, so the round can never be sped up by fast, confident answers. Pass `rounds: 24` (the engine default) unless a specific activity has a good reason to differ — that count, at the engine's tuned flight-time ramp, is what yields ~2 minutes. Never shorten the round to "get through it faster"; if a round feels short, the fix is the timing constants in `engine/arcade.js`, not a smaller `rounds` value.
- **Answers are real `<button>` elements, never 3D hit-picking.** This sidesteps the whole class of pointer-vs-drag bug this project already hit once (the hotspot amendment above) — the canvas only *displays* the flying item; tapping/clicking or pressing 1-9 on the lane buttons is what the student actually operates, so it is fully keyboard-operable for free.
- **Respects reduced motion and the rest of the accessibility panel already.** Camera sway, screen-shake and particle bursts are skipped under `data-reduced-motion=on`; the pacing (item flight time) ramps gently and is never so fast it becomes a reflex test.
- Where a falling-item lane game genuinely doesn't fit an activity's content, build an equivalent activity-specific 3D bonus moment instead (matching the "serious lab instrument" vs "video game" tone call already in this section) — but every simulation must have *something* genuinely game-like and dynamically 3D, not just static UI.

**Amendment — two game genres, always alternated, never the same one twice in a row (agreed
2026-09-17).** Diego: "I want more videogames. At least one in each simulation, to have
gamification, alternate it between arcade games, but also 3D realistic ones, like PlayStation games."
Two things follow: every simulation needs its bonus round (the rule above already said that), and the
*genre* must vary from one simulation to the next rather than every activity getting the same tunnel-
rush every time.

- **Genre 1 — arcade** (`engine/arcade.js`, `mountArcadeRush`): the fast, scored tunnel-rush described
  above. Reference: `sim-five-kingdoms-sorter`, `sim-fraction-bakery`, `sim-seed-germination-lab`
  ("Seed Species Rush").
- **Genre 2 — realistic 3D** (`engine/quest3d.js`, `mountQuest3D`): a calmer, third-person
  exploration/collection game — the student drives a small rover around a lit, shadowed arena for a
  fixed real-time session (`durationMs`, default 2 minutes), hunting for items matching a category
  banner that cycles as they collect. "Realistic" here means the actual realism levers a vendored,
  addon-free Three.js core provides — ACES filmic tone mapping, soft PCF shadow maps,
  `MeshPhysicalMaterial`, fog, a damped third-person chase camera — not literal console fidelity,
  which this stack cannot produce. Movement is keyboard-first (arrow keys/WASD, fully
  keyboard-operable for free) with a touch/mouse virtual joystick layered on top. Reference:
  `sim-vertebrate-sorting-lab` ("Backbone Quest").
- **The round is time-boxed, not item-count-paced.** `mountQuest3D` runs for a fixed wall-clock
  duration and ends automatically — this sidesteps the whole "a confident student blitzes through it"
  problem the arcade genre had to be fixed for (see the ~2-minute amendment above), by construction,
  rather than by tuning flight-time constants. Prefer this when adding a new genre or fixing pacing
  issues in either module.
- **Game-state deadlines (a round timer, an end-of-round trigger) must run on `setInterval`/elapsed
  wall-clock time, never on `requestAnimationFrame` alone** — `requestAnimationFrame` is for the
  cosmetic render/physics loop only. `mountQuest3D`'s countdown originally used a `requestAnimationFrame`
  loop for both drawing and the finish trigger and could stall under paint throttling; see
  [[discovery-lab-raf-throttling-pitfall]] and `engine/quest3d.js`'s `hudTimer`.
- **When you build a new simulation:** check which genre the simulations in the *same course* used
  last (same lookup discipline as the `mechanic` field — CLAUDE.md §10/§11) and use the other one. Two
  arcade rounds or two quest rounds back to back in the same course is the failure mode this amendment
  exists to prevent.
- **When a simulation's own gamification (rank/XP/streak on the main Investigate stage, not the bonus
  round) never actually ends, add a clear finish card once the investigation is fully done** — a short
  "Investigation complete!" summary (final rank, total XP, best streak), not just a quiet toast. Diego:
  "the game in the Investigate tab never finishes… it should have a clear end at some point." Keep the
  scoring itself addictive (XP, streak, rank-ups) — this only adds the missing finish line. See the
  `.invdone` card in `sim-vertebrate-sorting-lab` for the pattern.
- **Vary the specific mechanic *inside* a genre too, not just the arcade-vs-realistic-3D pick (agreed
  2026-09-18).** Diego: "please ensure this style of videogame is not always the same, ok? Vary them,
  never the same." `mountQuest3D`'s drive-a-rover-and-collect is a *reference implementation of one
  mechanic*, not the only shape "realistic 3D" is allowed to take. A course that already has a
  drive-and-collect quest round needs a genuinely different realistic-3D interaction next time it's
  this genre's turn — e.g. aim-and-launch at a target, assemble/place parts onto a 3D model, sort items
  off a moving conveyor, a first-person hidden-object hunt in a static scene. Same discipline as the
  `mechanic` field (CLAUDE.md §10/§11): check what the other simulations in the course already used —
  both the genre (arcade/quest) and, within quest, the specific interaction — before building a new
  one.
- **Chase-camera bug, fixed 2026-09-18 — worth re-deriving if you touch camera-follow code.**
  `mountQuest3D`'s third-person camera originally sat in *front* of the avatar's direction of travel
  instead of behind it, so pressing "forward" visually read as driving in reverse. The avatar's nose
  (the visor mesh) is modelled at local +Z, and `rotation.y = atan2(vel.x, vel.z)` is set so local +Z
  always points along the direction of travel — which means "behind the avatar" is local **-Z**, not
  +Z. The chase-camera offset must use `new THREE.Vector3(0, 0, -1)`, not `(0, 0, 1)`. If a future
  realistic-3D mechanic adds its own chase or follow camera, re-derive this from the model's actual
  forward axis rather than assuming a sign — this is exactly the kind of thing that looks fine in code
  review and only shows up as "backwards" when someone actually plays it.

**Amendment — a real Bonus Game Mechanic Library, not a 2-genre coin flip; visual bar set to
Gizmos/CK-12, not generic arcade (agreed 2026-09-23, standing rule).** Diego: the bonus rounds
across sims are landing as "basic, old-fashioned arcade" and repetitive — with dozens of sims
ahead, alternating only arcade-vs-quest3d converges on two mechanics repeated over and over, which
is exactly the boredom this section exists to prevent. He wants students to feel like gamers whose
game is the subject matter, referencing [Gizmos](https://gizmos.explorelearning.com/) and
[CK-12's Physics](https://interactives.ck12.org/simulations/physics.html)/
[Chemistry](https://interactives.ck12.org/simulations/chemistry.html) Interactives as the visual
and interaction bar to hit.

- **What Gizmos/CK-12 actually do differently — this is a distinct aesthetic, not just "more 3D."**
  They read as polished, semi-realistic interactive dioramas, not arcade games: clean, consistently
  drawn vector illustration (characters, props, environments — a believable little world, not
  neon/particle-heavy game chrome), staged isometric or side-view scenes, and — the important
  part — **direct manipulation with believable physics**: drag a car and it actually accelerates
  and coasts, flip a switch and current visibly flows, turn a dial and a wave/graph updates live in
  real time. The "game" feeling comes from *how satisfying and true-to-physics the manipulation
  feels*, not from lives/scores/lanes. Reach for this look specifically for a sim's core
  Investigate 3D scene (already required to be orbitable Three.js, per the amendment below) — not
  only the bonus round.
- **The mechanic library — a genre is not enough, the specific mechanic must vary too.** Below is
  the standing menu. Same lookup discipline as the `mechanic` field (§10/§11) and the existing
  arcade/quest genre alternation: before building a new bonus round, check what every other
  simulation in that same course has already used (both genre and specific mechanic) and pick one
  that hasn't appeared yet in that course. At library scale (dozens of sims), a mechanic may repeat
  *across different courses*, but never twice in a row and never more than roughly once every 8-10
  sims within the same course.
  - **Tunnel-rush** (existing, `engine/arcade.js`) — items fly down a lane toward the camera; tap
    the matching lane/key before they arrive.
  - **Rover-quest** (existing, `engine/quest3d.js`) — drive/steer a third-person avatar around an
    arena, collecting items matching a cycling category banner, timed.
  - **Launch-and-land** — aim and fire a projectile (trebuchet, pH-neutralising dropper, seed
    catapult) at a moving or positioned target, reading off an angle/power/variable that maps to
    the subject content; physics-real arc, not a fixed animation.
  - **Build-and-balance** — place/stack/assemble real 3D pieces onto a model (build a molecule,
    balance a food chain, stack a circuit) where physically-simulated balance/fit is the win
    condition, not a checklist.
  - **Sorting conveyor** — items move past on a real moving belt/stream; the student diverts each
    one into the correct bin in real time before it passes (classification, states of matter, parts
    of speech).
  - **Timing/rhythm catch** — a sweeping needle, pulsing indicator, or moving marker must be caught
    at the right instant, repeated across a short real-time round (reaction titration endpoint,
    metronome-paced vocabulary drill) — always generous/retry-friendly per §6's no-penalise-pacing
    rule, never a hard-fail reflex test.
  - **Hidden-object / first-person scene hunt** — a static, richly detailed 3D or illustrated scene
    the student explores (orbit/pan) to find and tap items matching a prompt, within a real-time
    window.
  - **Race/vehicle control** — steer or pace a vehicle/character along a track where the subject
    variable (friction, pH, translation accuracy) directly changes handling/speed, racing against a
    clock or a ghost.
  - **Tycoon/resource loop** — a short real-time resource-management loop (balance inputs/outputs —
    population growth, supply and demand, an ecosystem's energy budget) with visible, moving
    stock/flow feedback, not a static spreadsheet-style form.
  - **Precision instrument challenge** — operate a realistic 3D instrument (a virtual telescope,
    a titration burette, a balance) under a time or tolerance constraint, Gizmos-style: clean,
    labelled, physically believable controls rather than gamey chrome.
  - Where none of the above fits, design an equivalent activity-specific mechanic — the requirement
    is genuine mechanical variety, not forcing content into a mismatched template.
- **This does not relax any existing rule** — the ~2-minute/time-boxed duration, no-penalise-pacing,
  full keyboard operability, reduced-motion fallback, always-visible mute button, and "bonus, never
  mandatory, no fail state" rules from the amendments above apply to every mechanic in this library
  exactly as they apply to tunnel-rush and rover-quest today.
- **When building a new simulation:** plan the specific mechanic (not just the genre) at the same
  design-time step as `learningFocus` and the rubric — pick it from this library against what the
  course has already used, and note the choice in the commit/PR description so the pattern is easy
  to audit later at library scale.

**Amendment — competitor deep-dive on emdesigns.ai (Rachel Weiss / "PWO"), six more concrete
mechanics added to the library, and quiz-in-the-action as a first-class pattern (agreed 2026-09-28).**
Diego asked for a hands-on study of `emdesigns.ai/try` and `emdesigns.ai/arcade` — not just playing
them as a visitor, but reading the actual shipped source (these are plain static builds with no
server-side hiding, so their HTML/JS is genuinely inspectable, the same way a browser's "view source"
always has been) — specifically to bring back techniques for Discovery Lab's own bonus rounds. Ten-plus
finished games were surveyed; several use genuinely different engines and integration patterns from
anything built here so far. Nothing below should be copied verbatim (their art, copy and code are
theirs) — these are the *techniques*, re-derived for Discovery Lab's own stack and rules:

- **Quiz-in-the-action, not quiz-as-checkpoint — a new standing option alongside the modal quiz
  stop.** Their "Coffee Run" (a genuine Three.js subway-surfers-style 3D endless runner) never pauses
  for a question: a prompt banner appears above the track mid-run, three lanes each become a physically
  distinct, colour-coded "door" labelled with one answer choice, and the student answers by literally
  steering the runner through the correct door while still dodging obstacles — right or wrong, the run
  never stops. A wrong door doesn't fail the run either: it shows a small in-place toast ("Answer:
  2:30 PM · it comes back soon") naming the correct answer plus a one-line memory hook, then play
  continues immediately. **This is now an available pattern for any Discovery Lab bonus round or even
  an Investigate mechanic that already involves steering/choosing a lane/track**: instead of stopping
  the game for a multiple-choice modal, make the answer choices literal physical lanes/targets/doors
  the student steers into mid-action. Prefer this over a modal quiz stop wherever the base mechanic
  already has lanes, a cursor, or discrete targets to steer among — it keeps the "video game" feeling
  continuous instead of interrupting it with a form.
- **A lightweight custom Canvas-2D "pseudo-3D" renderer is a legitimate, cheaper alternative to full
  Three.js for a cinematic action scene — a new available technique, not a replacement for the
  Three.js rule above.** Their "Crowd Surge" (a medieval siege auto-battler) renders real depth and
  motion using only a 2D canvas: one perspective-projection formula maps game-world (x, y) to screen
  space with distance-based scaling (things further away are smaller and sit higher on screen — the
  classic pseudo-3D "road" trick), composited over a single static, painterly AI-generated background
  image per stage (swapped for a brighter "victory" version on clearing it), with actors drawn from one
  small sprite-sheet and every bit of "juice" (particle bursts, screen-flash on a big hit, a pulsing
  raid-warning banner, floating "×3" text at a multiplier gate) hand-coded as plain canvas draw calls —
  the whole engine file is about 10KB, no WebGL, no asset pipeline. **Reach for this instead of full
  Three.js when a scene wants a strong sense of depth and spectacle but doesn't need real orbit/rotate
  camera control** (contrast with CLAUDE.md's existing orbitable-Three.js default for the core
  Investigate 3D scene, which stays the right call whenever drag-to-orbit itself is part of the
  learning moment). This is exactly in Discovery Lab's own spirit (no CDN, no build step, tiny file,
  fully hand-editable) and is worth promoting to a shared `engine/` module once a second simulation
  wants it, the same way `arcade.js`/`quest3d.js` themselves started as one activity's bespoke build.
- **Six more named mechanics for the standing Bonus Game Mechanic Library above** (same "check what the
  course already used, pick one not yet used" discipline applies):
  - **Steer-through-the-answer runner** — an endless-runner/lane-dodge base (à la tunnel-rush) where
    quiz answers are colour-coded doors/lanes steered into mid-run, per the quiz-in-the-action pattern
    above, instead of a separate multiple-choice screen.
  - **Auto-battler tug-of-war** — a continuous, mostly-watch-and-nudge simulation (units spawn on a
    timer, march toward and multiply at a "recruit more / tougher" fork the student drags between,
    clash automatically with periodic enemy waves, chip down a shared health bar) where quiz answers
    between stages grant a persistent-for-the-run upgrade that visibly changes the next stage's tactics
    (e.g. new weapon, tougher units) — good for content with an escalating-stages structure (a process
    with repeated cycles, a multi-part campaign, successive trophic levels).
  - **Grow-by-collecting arena (".io-style")** — steer a small avatar around a timed arena absorbing
    correctly-labelled clutter/resources while avoiding or out-growing rival bots, with a live
    in-round leaderboard; special glowing pickups trigger a quiz question that "powers up" the avatar
    on a correct answer. Good for sorting/classification content where "collect the right category of
    thing, avoid the wrong one" is the whole point.
  - **Reskin a classic, universally-known arcade format** — Tetris, Pac-Man, Frogger, Wordle,
    word-scramble, paper-toss and similar formats need zero tutorial because everyone already knows
    how to play them; the design effort goes entirely into the visual theme and how quiz content maps
    onto the mechanic (e.g. a Frogger-style "cross safely" where each lane is labelled with an answer
    choice, or a Wordle-style guess-the-term drill for vocabulary). Consider this whenever a genuinely
    new bespoke mechanic isn't warranted but tunnel-rush/quest3d have both been used recently in that
    course — a well-known format executed with Discovery Lab's own art and content still counts as
    real mechanical variety against the "check what's been used" rule.
  - **Speech-bubble shooting gallery** — a scenario/question appears in a speech bubble; several
    labelled targets (cannons, doors, platforms) are the answer choices; hitting the right one pops the
    bubble and scores, hitting the wrong one visibly misfires (their reference used Phaser 3, a real
    lightweight 2D game framework — vendoring a small MIT-licensed engine like Phaser is worth
    considering for a sprite/physics-heavy mechanic where hand-rolled canvas code would be more work
    than a purpose-built 2D framework, the same judgement call already made for Three.js).
  - **Cosmetic avatar choice** — a low-cost, no-mechanical-difference pick of who/what represents the
    student (their reference: "who's running today?", a boy/girl runner choice, explicitly "same
    ninety seconds either way") is a cheap way to add investment and representation to any runner/
    avatar-based mechanic; keep it purely cosmetic so it never becomes a hidden difficulty or content
    fork.
- **A confirmed real-world instance of "cost time, never health" as a no-fail-state design** — their
  "Priority Rush" states its own rule on the title card: "Nothing here can hurt you. Everything here
  can cost you time." This is a concrete worked example of CLAUDE.md §6's existing "no interaction that
  penalises a student for taking their time" rule *combined* with a genuine sense of urgency: instead of
  a health bar or a fail state, going slowly costs progress toward the objective (making the meeting,
  clearing the level in time) while nothing ever kills the run outright. Prefer this shape — urgency
  through an objective/clock, never through a punishable health/lives system — for any new bonus
  mechanic that wants stakes without contradicting the no-penalise-pacing rule.
- **What was seen but is NOT being adopted, and why, stated so it doesn't get re-proposed later:** one
  of their games ("Spark Circuit") ships the actual Godot game engine compiled to WebAssembly — a real,
  professional option in general, but a multi-megabyte opaque binary blob is the exact opposite of
  Discovery Lab's own "no build step, any activity editable by opening one file, everything vendored
  and hand-inspectable" engineering rule (Section 10). Stick to plain ES modules, Three.js, and
  hand-written Canvas 2D (optionally a small vendored framework like Phaser for a sprite-heavy
  mechanic) — never a compiled game-engine binary — for every Discovery Lab simulation.
- **Immediate, in-place wrong-answer feedback with a memory hook, not just "incorrect."** Coffee Run's
  toast pattern above ("Answer: X · [one-line reason/mnemonic]") is a good concrete reference for how
  §4's existing "every click path needs immediate in-place feedback" rule should read in a bonus round
  specifically: name the right answer and give a one-line reason or hook, in place, without stopping
  play — never a bare "wrong" with no correction shown.

**Amendment — at least THREE hands-on, things-move moments in every Investigate, on top of the
bonus round, hard rule going forward (agreed 2026-09-18).** Diego, after seeing Mission: Blue
Planet's first cut (a slider plus a static-looking floating egg): "this looks quite static... there
is only one thing you are playing with in each simulation... I want the student to have at least one
video game moment and then at least three moments when they are managing things and things are
moving and it's dynamic." His comparison point is explicit: it should feel like "playing a Mario
Nintendo video game" — pressing keys or using the mouse and *something visibly, exaggeratedly
moves* — not a form with a live-updating number next to it. This is additive to, not a replacement
for, every existing gamification rule above (arcade/quest bonus round, badges, streaks, XP) — it is
about the core Investigate/Experiment stage itself, which was still reading as one static control
even in simulations that already had a bonus round bolted on.

- **The floor is now four distinct moments per simulation**, not one: **(1)** at least one bonus
  arcade/quest round (already mandatory, see above) that plays like a real video game, **plus (2), (3)
  and (4)** — at least three separate hands-on interactions inside Investigate itself where the
  student actively manages something and watches it move/grow/shrink/fall/rise, each with its own
  clear moment of feedback (a splash, a burst, a camera punch, a pop), not just a number changing in
  a corner. A single slider driving a single visual is a policy miss now, regardless of how correct
  the underlying model is.
- **Real 3D wherever the topic can carry it, not just in the bonus round.** The core Investigate
  scene itself should default to an orbitable Three.js scene (drag to orbit, scroll to zoom, exactly
  the pattern already used in `sim-seed-germination-lab`/`sim-cuvier-deep-dive`) with continuous idle
  motion — bobbing, drifting, a slow auto-orbit — so the scene is never perfectly still even before
  the student touches anything. Reference implementation: `sim-mission-blue-planet`'s Salinity &
  Buoyancy Station, rebuilt 2026-09-18 around three explicit moments — (1) **Mix the Brine**: tap a
  shaker to add salt pinch by pinch, each tap spawning a falling/dissolving particle burst, not a bare
  slider; (2) **Drop Test**: a button that sends a 3D object falling with a splash, ripple ring and a
  camera "punch" (brief dolly-in) on impact, then continuous bobbing at rest; (3) **Catch the
  Reading**: a sweeping needle the student must time a click against to "lock in" a result — a real
  timing mini-game, generous and never punishing (unlimited retries, no score penalty, see the
  no-penalise-time rule in §6), but still a skill moment, not a passive readout.
  Keep the exact slider/preset controls too where they help precision or accessibility — the fix is
  to make them one option alongside the game-like ones, never the *only* option.
  **Vet camera-orbit fixes before trusting them:** a perfectly rotationally-symmetric scene (a plain
  cylinder tank, say) can make an orbit that works correctly in code look "broken" in a screenshot
  because nothing on-axis changes — put at least one off-axis landmark (a dock, a prop, a label) in
  every 3D scene specifically so orbiting is visibly rewarding, and verify with a drag that actually
  moves an off-axis object across the frame, not just by eyeballing a symmetric object from two angles.
- **Every one of the three moments needs its own juice.** Reuse the shared burst-particle pattern (a
  small DOM/Canvas particle pop layered over the 3D or 2D stage — see `burst()` in
  `sim-mission-blue-planet`) for taps, drops and catches alike, plus at least one camera or scale
  "punch" on the biggest moment (typically the drop/impact). No interaction should ever resolve
  silently.
- **This is a floor for every future simulation, science or otherwise (Spanish, primary, A-Level,
  everything)** — Diego was explicit that this applies "moving forward" to all subjects, not just
  science, and is not a one-off fix to Mission: Blue Planet. When designing a new activity's
  Investigate stage, explicitly plan out what the three-plus hands-on moments will be *before* writing
  any code, the same way `learningFocus` and the rubric are planned up front.
- **This does not relax anything in §6 (accessibility).** No-penalise-pacing, keyboard operability,
  reduced-motion fallbacks and a non-3D/non-drag alternative path all still apply to every one of these
  moments — "exciting" and "accessible" are not in tension here, they are both required.

**CRITICAL, STANDING RULE — every manipulative must depict a real, recognisable object, never a bare
coloured block, letter or number standing in for one (agreed 2026-09-23, applies to every simulation,
every subject, from now on).** Diego, looking at `sim-fraction-bakery`'s Icing Ratio Mixer: "can you
make it more visual? so the student can see a chocolate bar, or whatever whilst doing the practice, not
just numbers and letters? Apply this always, the simulations need to be also for visual learners. This
is a critical rule, clear?" The ratio strip was rendering each unit as a flat coloured rectangle — correct
mathematically, but a visual learner sees "a red box" and "a white box," not an icing colour on a cupcake.

- **Wherever a mechanic manipulates a countable quantity of a real-world thing (icing, chocolate,
  tickets, seeds, coins, animals...), render each unit as that thing, drawn as a small recognisable
  SVG icon or illustration — not a flat rectangle, a letter, or a bare digit standing in for it.**
  `sim-fraction-bakery`'s fix is the reference pattern: `cupcakeSVG()`/`cupcakeRowSVG()` (a pleated
  paper case plus a piped frosting swirl, coloured per unit — red-iced vs. white-iced) replaced the
  Icing Ratio Mixer's flat blocks, and `chocolateBarSVG()`/`chocolateBarPartialSVG()` (a rounded,
  snappable, warm-brown bar with visible squares) replaced the Fair-Share Kitchen's and the orient
  diagram's abstract bars. Both are small, self-contained SVG-string-building functions local to that
  activity's `<script>` — this is not a shared engine module, because the *object* differs by activity
  (a cupcake here, something else entirely for a different topic); write a new one each time, matching
  whatever real object the content is actually about.
  **Test before calling it done:** could a student who has never seen a maths textbook still tell,
  from the picture alone, roughly what quantity of what is being compared? If the honest answer is "only
  if they can already read the fraction/ratio," the visual is not carrying its own weight yet.
- **This is stricter than, and does not replace, the existing real-photo rule (§4's 2026-09-07/08
  amendments).** That rule is about photographing a real object that exists and can be photographed (a
  computer, a plant). This rule is about *illustrating* a countable manipulative so it reads as the real
  thing it represents, which applies even to purely abstract Maths/Spanish/etc. content that has no
  single photographable subject — an icing swirl or a chocolate square is drawn, not photographed, and
  that is fine; SVG illustration is the right tool here, same as CLAUDE.md already says for anything
  that isn't a photographable real object.
  Similarly, when a stage displays a fixed number of pre-set discrete things (a fraction bar model's
  segments, a set of match cards), even the *unshaded/default* state should read as a real object at
  rest (e.g. `sim-fraction-bakery`'s Fraction Model Workshop segments are styled as pale iced squares on
  a bakery display bar, not blank white rectangles) — the "before" state is still part of what a visual
  learner is looking at, not just the "after."
- **A slider, a number readout and a decimal answer are still required alongside the visual, never
  replaced by it** — the visual is additive scaffolding for the exact same underlying calculation, not
  a substitute for the maths. Numeric precision (the slider value, the readout, the exact/decimal
  answer) stays exactly as accurate as before; only the *representation* of each counted unit changes
  from an abstract block to a real object.
- **Apply this retroactively when next touching an existing activity, and always for new ones.** Check
  any Investigate mechanic that currently renders countable units as flat coloured rectangles, bare
  numbers, or single letters standing in for a real thing, and redraw them as the real object the
  moment that activity is next opened for any other change — the same "fix it when you're back in
  there" discipline already used for other retroactive amendments in this file (e.g. the marker-only
  data split). Do not wait for a separate feedback round to ask for it a second time.

---

## 5. Evidence export — the assessment engine

Every activity produces **one file** when the student clicks **Generate Learning Evidence**, via a real client-side PDF generation function (not `window.print()` — that opens a manual print dialog and breaks the filename/layout consistency we need):

**Filename convention**: `Student_Course_Module_Activity_Date.pdf`

**PDF (the only download, and the official submission)**: human-readable, includes the mission, results, all answers, auto-marked score, the full rubric with level descriptors, and the **direct URL to the simulation** — so a parent or the head of department can open the live activity itself, not just read a static record. This is the only file the student ever has, and the only one they upload to the school's LMS.

**Hard rule — the PDF must qualify as a "lab report," not just informal "evidence" (agreed 2026-09-18,
non-negotiable).** Diego: this PDF has to satisfy an online school's requirement for a submittable lab
report — the same standing a physical, in-person school's paper lab report has — not read as a casual
activity summary. Two concrete, permanent requirements follow from this:

- **The wording "Discovery Lab Report" must appear on the document.** The masthead (top of page 1,
  `t("pdf.masthead")` in `engine/i18n.js`) reads `"DISCOVERY LAB REPORT - LEARNING EVIDENCE"` in
  English and `"DISCOVERY LAB REPORT - EVIDENCIA DE APRENDIZAJE"` in Spanish — note "Discovery Lab
  Report" stays in English in both, as the product's formal document-type name, exactly like a school
  wouldn't translate "IB Diploma" mid-sentence. Never revert this back to a generic "Learning
  Evidence"-only masthead, and never drop the phrase when touching the PDF layout.
- **Every page is numbered** ("Page N of TOTAL", stamped once at the end of `buildPDF()` after every
  page exists, via `doc.internal.getNumberOfPages()` — see `engine/engine.js`). A multi-page formal
  report needs this regardless of subject matter.

Judge every future PDF change against the question "would this hold up next to a lab report from a
physical school, if an online-school principal or registrar looked at it?" — student name, course,
completion date, activity ID, a stated objective, a real scientific-method structure (hypothesis,
variables, results, analysis, conclusion), raw data (the Investigation Record table), objectively
graded and teacher-graded sections with a visible rubric, and now explicit "lab report" labelling and
page numbers are the bar. If a change would weaken any of those, don't make it without flagging it
first.

**Amendment — the PDF must be a reproducible marking specification, not just a scoring summary
(agreed 2026-09-17, non-negotiable).** Diego: a rubric row that only states a mark ceiling ("Scientific
reasoning: 3 marks") doesn't tell the marker what evidence earns each mark — the marker should never
have to invent the mark scheme from the wording of the question. This applies to every constructed
response (Explain, Apply) on every activity, current and future.

- **Every constructed response's `config` needs a `markingScheme` array, not a flat `expectedPoints`
  list.** One entry per available mark: `marks` (usually 1), `criterion` (the specific, assessable
  thing that earns it — not a vague theme), `accept` (acceptable alternative/equivalent wording, so a
  marker never requires exact keywords when the scientific meaning is clear), `insufficient` (a common
  response that looks right but doesn't earn the mark, where useful), and `dependsOn` (the 0-based
  index of another point in the same array that must also be met, or omit it if the point is
  independent). `maxMarks` must equal the sum of `markingScheme[].marks`. `expectedPoints` still works
  as a fallback for activities not yet migrated (`wrapConstructed()` in `engine/engine.js`) — this is
  backlog, not a blocker, for anything built before this amendment, same status as the bilingual
  `config.es` backlog above — but every new activity gets `markingScheme` from the start, no
  exceptions. See `_template/config.json`'s `explain`/`apply` for the pattern, and
  `sim-mission-blue-planet` for the reference activity (rebuilt against this amendment).
- **Every non-auto rubric criterion needs an explicit `source` string**, stating in plain English
  exactly which question's marks it equals (e.g. `"= the Explain question's 3-point marking scheme
  above, one-to-one. Do not award these marks a second time here."`) or, if scored holistically across
  more than one answer, saying so explicitly and stating that it never overlaps with other criteria's
  marks. This is what stops the exact failure Diego flagged: a written question given, say, 6 available
  marks while separate rubric criteria simultaneously total 8, with no stated relationship between the
  two systems. Every mark in the final total must have one clear, named source — auto-marked, a named
  question's marking scheme, or an explicitly-scoped holistic criterion — never an unexplained
  duplicate or an orphaned total that doesn't add up. `engine.js` renders `source` both in the on-page
  "How this is marked" card and in the PDF's rubric table (`buildEvidence`/`drawRubric`).
  `markingInstructions` must also spell out this relationship in prose (see `_template/config.json`'s
  and `sim-mission-blue-planet`'s for the wording pattern), not just rely on the reader inferring it
  from the two structures matching.
  **PDF layout**: the constructed-responses section (`buildPDF`'s written-answers block) prints, per
  question: the student's actual response (labelled distinctly as evidence, never blended with marking
  rules), then every marking-scheme point with its mark value, criterion, accept/insufficient wording
  and any dependency, then a blank "Marks awarded: ____ / max" line — never just a bare "Teacher: ___ /
  max marks" line with no guidance, which is the old behaviour this amendment replaces.
- **Raw evidence, not a reduced label.** Where a simulation can observe something continuously or with
  more granularity than a simple pass/fail (an egg floating progressively higher, not just "Floats" —
  Diego's own example), log and export the graded reading (e.g. a percentage, a measurement) as its own
  Investigation Record column, in addition to or instead of any binary summary, so a marker can verify
  a specific claim in the student's writing against real per-trial data — not just trust the student's
  prose description of what they saw. `sim-mission-blue-planet`'s `buoyancy` column (percentage of the
  egg's own height above the surface, or "resting on the tank floor") is the reference pattern; find and
  fix any other activity that reduces a genuinely continuous observation to a bare label like this when
  next touching that activity.
- **Judge every future written-question or rubric change against this question:** could a teacher or an
  AI marker, reading only the PDF and never opening the simulation, award the same mark as another
  marker doing the same, using only the evidence and rules on the page? If the rule is "use your
  judgement" where a specific, assessable point could instead be named, that is a policy miss.

**Amendment — analytic mark scheme vs. performance rubric are two different tools; never blur them,
and this whole spec is subject-agnostic (extended 2026-09-18, whole-library audit, still
non-negotiable).** Diego, after the Mission: Blue Planet fix: apply the same standard to every
existing simulation, not just the one that prompted it, and make it permanent for every future one.
This extends the amendment above — same schema, same engine — with the parts that were still implicit:

- **Mark scheme vs. rubric are not interchangeable labels.** Use an **analytic mark scheme**
  (`markingScheme`, point-by-point) for anything with specific knowledge/reasoning/evidence points that
  can be individually identified and awarded — this is what Explain/Apply questions need. Use a
  **performance rubric** (`levels`, one descriptor per mark value) only for genuinely holistic
  qualities — communication, evaluation, quality of argument, practical technique — where the
  performance can't be cleanly split into independent named points. Never call a bare list of ceiling
  descriptions ("3 marks: good reasoning") a "rubric" — that is neither tool, just an unmarked total.
- **A holistic criterion's `levels` array must be complete, every time — 0 through max, no gaps, no
  exceptions.** A 0-2 criterion defines 0, 1 and 2; a 0-3 criterion defines 0, 1, 2 and 3. This was
  already the rule from the 2026-09-08 level-descriptors amendment above; treat any existing criterion
  missing a level as being in the same non-compliant state as one missing `levels` entirely.
  Communication-type descriptors should read like: *0 — too unclear/incomplete for the reasoning to be
  followed reliably; 1 — main meaning understandable, but organisation/precision/vocabulary has
  problems; 2 — clear and logical, appropriate subject vocabulary, precise enough to follow easily.*
  Spelling/grammar should only cost a communication mark when it actually harms clarity or meaning —
  never penalise minor language slips on their own when the scientific/academic communication is still
  clear. Adapt the same three-tier shape to whatever the criterion actually measures in each subject.
- **Auto-marked and teacher-marked stay visibly separate everywhere** — this was already true
  (`pdf.kc-auto` vs `pdf.written-answers` are already distinct PDF sections with the auto section
  showing awarded/available marks inline and the written section showing the full marking scheme) —
  treat any future PDF change that blurs this distinction as a regression, not a redesign.
- **This whole structure is deliberately subject-agnostic, not a Marine Science special case.** Every
  field (`markingScheme[].marks/criterion/accept/insufficient/dependsOn`, rubric `criteria[].source`,
  `levels`) is generic data the shared engine renders the same way regardless of subject — a Spanish
  vocabulary activity's "two distinct reasons" question and a Biology activity's causal-chain question
  use the exact same schema, just different words in `criterion`/`accept`. Never special-case rendering
  logic in `engine.js` for a specific subject or activity; if a new kind of assessed question doesn't
  fit the schema, extend the schema (and this section), not the PDF code for one activity.
- **Multiple-choice answers print as the answer TEXT, never the option id (engine v29, 2026-11-27).** `buildPayload` adds `student_answer_text` / `student_prediction_text` (ids mapped to labels) and both PDF builders use them, so a marker reading only the PDF sees what the student actually chose. New question types must provide a readable text form the same way.
- **Never truncate assessment evidence in the PDF.** `drawTrials()` in `engine/engine.js` used to
  `.slice(0, 16)`/`.slice(0, 18)` header and cell text — a genuine bug against this standard, fixed
  2026-09-18 to wrap every header and cell with `splitTextToSize` and grow row height to fit, with the
  header re-drawn on a fresh page when a table breaks across pages. If a future change to `drawTrials`
  or any other PDF table reintroduces a fixed-character cutoff on evidence text, that is a regression a
  reviewer should catch on sight.
- **Question wording and marking scheme must assess the literal same thing.** If a question asks for
  "two reasons," the marking scheme must state what counts as two *genuinely distinct* reasons, not
  silently split one causal chain (fact → mechanism → conclusion) into two "reasons" plus a bolted-on
  third point. Prefer scoring a causal chain as points along the chain (e.g. 1 mark comparison, 1 mark
  mechanism, 1 mark application of the mechanism to the specific question asked) over forcing an
  artificial two-reasons frame onto content that is really one chain — see
  `sim-mission-blue-planet`'s Apply question for the corrected pattern.
- **Prefer marks that require the student's own investigation evidence over recall-only marks** where
  the question is investigative — phrase the relevant `markingScheme` point so a generic, sim-free
  answer can't earn it (e.g. "quotes at least two of the student's own logged trials," not just "states
  the trend"). This is what makes the exported evidence prove the activity was actually done, not just
  that the student already knew the fact.
- **Authoring requirement, going forward — an activity is not complete without these fields defined at
  design time, not bolted on after.** When building a new teacher-marked question (Explain, Apply, or
  any future constructed-response stage), design the `markingScheme` alongside the question itself,
  the same discipline already required for `learningFocus` and `orient.successCriteria`: what is being
  assessed, how many marks, what earns each one, acceptable equivalents, an insufficient-response
  example where it helps, any dependency between points, which rubric criterion the marks feed into
  (`source`), and what raw simulation evidence (trial data, not just a summary) needs to be exported to
  verify it. Do not build the activity first and patch in a rubric afterward.
- **Pre-publish QC test, added to the existing "flip status to live only once activity.html actually
  works" step in Section 11:** before flipping a simulation to `"live"`, generate its PDF (as done for
  every other QA pass) and ask: *could a competent teacher who has never seen this simulation mark the
  student's work accurately and consistently using only this PDF?* If the answer is no — a question's
  intent is inferable but not stated, a total doesn't add up, evidence needed for marking was reduced to
  a label, or a table cut off a value — the marking spec or evidence export is incomplete, not just
  imperfect, and blocks going live the same way a missing `learningFocus` would.
- **Whole-library audit status (2026-09-18):** every existing simulation was migrated to this schema in
  one pass — `markingScheme` replacing `expectedPoints`, `source` added to every non-auto rubric
  criterion, question/scheme alignment checked, and any reduced-to-a-label evidence field promoted to a
  real Investigation Record column — see each activity's own `config.json`/`activity.html` and bumped
  `activity_version` for the specifics. Any activity still showing `expectedPoints` in its `config.json`
  after this date has regressed or was added incorrectly; treat it as a bug, not a style choice.
  **Superseded by the split below (2026-09-18, same day):** `markingScheme` itself has since moved out
  of `config.json` entirely into a new marker-only `marking.json` — see the amendment immediately below.
  Anything here about `markingScheme` living in `config.json` is history, not current state.

**Amendment — split config.json (public) from marking.json (marker-only); Formative vs. Assessed Mode;
client-side best-effort, not real security (agreed 2026-09-18, whole-library migration, non-negotiable).**
Diego: every simulation PDF must work as a complete marking document for the teacher, while a student
must never be able to access the analytic marking scheme, acceptable alternatives, insufficient-response
examples, mark dependencies or content-specific rubric descriptors before they submit — and this must
not rely on merely not-rendering that data, since anything shipped to the browser (config.json, network
traffic, JS, localStorage) must be assumed readable by a technically curious student. This was discussed
in depth: **true** non-delivery before submission needs a real server that only releases marker-only data
after recording an authentic submission — a server this project deliberately does not have (Section 7's
"nothing ever leaves the browser" is a foundational, disclosed design choice, with Primary Enrichment as
the one existing exception). Diego chose the client-side best-effort path for now, real backend-enforced
security deferred as a separate future decision. **This is documented honestly here — never describe
anything below as securely preventing a determined student from finding marker-only data.**

- **Two files per activity, from now on: `config.json` (public, student-facing) and `marking.json`
  (marker-only).** `config.json` may NEVER contain `markingScheme`, `expectedPoints`, `accept`,
  `insufficient`, `dependsOn`, rubric `levels`, rubric `source`, or `markingInstructions` — full stop,
  for every activity, formative or assessed. Those fields live ONLY in the sibling `marking.json`, which
  `engine/engine.js`'s `fetchMarking()` fetches lazily — **never on page load, only at the moment a
  teacher/marker PDF is actually built** (`generateTeacherPDF()`). `marking.json` is English-only, never
  translated (same standing as the old `markingInstructions`/`expectedPoints` rule), and is matched back
  to `config.json` by `activityId`/rubric criterion `key`. See `_template/config.json` +
  `_template/marking.json` for the canonical pattern, and `sim-mission-blue-planet` for the reference
  migration.
- **Student-facing rubric is now generic by construction, not by data hygiene alone.** Every non-auto
  rubric criterion in `config.json` needs a `studentHint` — a short, generic, non-content-revealing
  statement of the assessed skill (e.g. *"Use evidence clearly from your own investigation to support
  your answer,"* never *"identify higher salinity, explain increased density, link this to buoyant
  force..."* — that sentence belongs only in `marking.json`'s `levels`). `engine.js`'s on-page "How this
  is marked" card (`buildEvidence`) and the safe rendering path deliberately **never read `levels` or
  `source` at all**, even if a config accidentally still carried them — this is a code-level refusal, not
  just a documentation rule, precisely so a future mistake in a `config.json` can't leak content through
  the UI. Constructed-response questions (Explain/Apply) get an analogous `skillFocus` field — a short,
  safe line like *"Apply what you found to a new situation and give clear, well-explained reasons"* —
  shown right under the question, never the per-point `markingScheme`.
- **Formative Mode (default — omit `assessmentMode`, or set it to `"formative"`).** Practice work, this
  project's normal 1:1-tutoring case. Behaviour is otherwise unchanged from before this amendment: the
  student clicks one "Generate Learning Evidence" button and gets ONE combined PDF (their evidence +
  the full marking specification), because this project has no separate teacher portal — the tutor marks
  from the exact file the student uploads to Learning Lab. What changed is only *where the marking data
  comes from* (a lazy fetch of `marking.json` at generate-time, not `config.json` at page-load) and that
  the on-page rubric card was never leaking content anyway. No locking, no split PDFs, no `?teacher=1` —
  none of that machinery applies here, by design, since a single tutoring student generating their own
  complete evidence file the moment they finish is not the scenario this amendment is defending against.
- **Assessed Mode (`"assessmentMode": "assessed"` in `config.json`) — for graded homework, tests, or any
  activity where several students might complete the same assessment at different times.** The sequence:
  student finishes → clicks **Final Submit** (a confirm dialog states answers will be locked) →
  `state.locked = true` and `state.submittedAt` are recorded → `sim.recordTrial`/`clearTrials`/
  `resetInvestigation`/`setResult`/`setScienceMethod`/`mark` all become no-ops (the one central
  enforcement point every activity's own Investigate code gets for free, no per-activity change needed)
  → Predict/Explain/Apply/Check inputs are disabled and a "submitted, locked" banner is shown on those
  stages → the student automatically gets ONLY a **submission receipt** PDF (`buildStudentPDF` —
  their own answers/evidence + a confirmation + timestamp, explicitly masthead'd "SUBMISSION RECEIPT",
  never "REPORT", and never fetches `marking.json` at all). The complete **teacher marking PDF**
  (`buildPDF`, unchanged full format) is a SEPARATE action, only shown when the page is opened with
  `?teacher=1` in the URL — a convenience gate for Diego's own use during or after a 1:1 session (e.g. he
  clicks it himself, screen-sharing or reviewing the device afterward), explicitly **not security**: the
  file is still a plain fetchable static file, `?teacher=1` just keeps it out of the default flow so a
  student doesn't casually stumble into generating and forwarding the full mark scheme to classmates who
  haven't submitted yet. This directly addresses Diego's "one student shares the answer key with the
  class" concern for the common case, without pretending to stop a determined student.
- **What this does NOT achieve, stated plainly for anyone reading this later:** a technically curious
  student can still fetch `marking.json` directly by URL at any time (before, during or after the
  activity) since GitHub Pages has no server logic to gate it by submission status; `?teacher=1` is a
  discoverable URL parameter, not an authentication check; and `state.locked` lives in the student's own
  `localStorage`, so clearing site data resets it. None of this is exam-grade security. If Discovery Lab
  is ever used for a genuine, must-be-secure examination, that requires the real-backend approach
  (marker-only data held server-side, released only after an authenticated, server-recorded submission)
  discussed and explicitly deferred in this amendment — do not build ad hoc client-side workarounds
  toward that goal; escalate it as its own decision when it's actually needed.
- **Existing-activity default:** no currently-live activity sets `assessmentMode: "assessed"` — every one
  of the 15 migrated stays on Formative Mode (matching real current usage: 1:1 tutoring practice, not
  graded tests). The toggle exists and is fully wired in the engine for whenever Diego actually wants to
  run something as graded.
- **Whole-library migration status (2026-09-18):** every activity's `config.json` had `markingScheme`/
  `accept`/`insufficient`/`dependsOn`/rubric `levels`/rubric `source`/`markingInstructions` moved into a
  new sibling `marking.json`, and every non-auto rubric criterion gained a safe `studentHint`. Any
  activity whose `config.json` still contains any of those marker-only fields after this date has
  regressed; treat it as a bug on sight, the same status as a missing `learningFocus`.

**Amendment — SUPER-CRITICAL, RELEASE-BLOCKING: question, analytic mark scheme, rubric descriptors and
final scoring structure must all describe the literal same assessment (agreed 2026-09-18, whole-library
audit, permanent standing rule).** Diego found the Marine Science Apply question asking for "TWO
reasons" while the `markingScheme` actually rewarded three linked scientific steps (compare salinity →
density mechanism → buoyancy/effort consequence) — a real mismatch between what the student was asked
to do and what was marked. This is now a permanent, super-critical rule, not a one-off fix, and it never
needs to be re-explained in a future chat.

- **The question shown to the student must directly match what the mark scheme rewards.** Never reward
  content the question did not reasonably ask for, and never ask for one kind of thinking (e.g. "give two
  reasons") while marking a different one (e.g. three linked steps of a single causal chain). If the mark
  scheme rewards *explanation*, the question must ask the student to explain. If it rewards *evaluation*,
  the question must ask for a judgement supported by evidence. If it rewards *comparison*, the question
  must clearly ask for a comparison. If full marks genuinely need three linked steps, the question's
  wording should make that expectation reasonable and clear — **without revealing the answer** (state the
  required moves — e.g. "compare X, then explain the effect of Y on Z" — never the specific content that
  earns each mark; that stays in `marking.json`).
  **Reference fix:** `sim-mission-blue-planet`'s Apply question was rewritten from "give TWO reasons" to
  *"Explain why a tourist floats much more easily in the Dead Sea than in ordinary ocean water. In your
  answer, compare salinity and explain the effect of density on buoyancy,"* with a matching 3-point
  `markingScheme` (1: compares salinity of the two seas; 1: explains higher salinity → higher density;
  1: explains higher density → greater buoyant force → less swimming effort). Use this as the template
  for any similar chain-forced-into-two-reasons mismatch found elsewhere.
- **Rubric level descriptors must always restate the exact same analytic points as the mark scheme —
  never a different route to the same score, never an extra requirement introduced only in the rubric,
  never an analytic point silently dropped from the summary.** If the 3-point `markingScheme` for a
  question is (1) evidence, (2) mechanism, (3) judgement, the criterion's `levels` array must describe
  those same three things at every band — 0 (none achieved), 1 (any one achieved), 2 (any two achieved),
  3 (all three achieved) — not a vaguer or different-sounding holistic paraphrase that happens to land on
  the same mark values. **Reference fix:** `sim-mission-blue-planet`'s `use_of_evidence` and `reasoning`
  criteria in `marking.json` were rewritten so every level (0-3) explicitly names all three analytic
  points from the matching `markingScheme`, e.g. level 3: *"Uses relevant low- and high-salinity evidence
  from their own investigation, explains the density/buoyancy mechanism correctly, and states whether the
  hypothesis was supported using that evidence — all three analytic points present."* Mirror this
  "0/1/2/3 of N points achieved" shape for any criterion whose rubric levels were written before this
  amendment and don't already visibly restate the full mark scheme.
- **The final test, to be applied to every teacher-marked question on every simulation, existing or
  new:** *if a teacher reads only the student-facing question and then reads the marking scheme, do the
  marks reward exactly what the student was asked to do — no more, no less?* If the answer is not clearly
  yes, the assessment is not release-ready — fix the question wording, the `markingScheme`, or the rubric
  `levels` (whichever is actually wrong) before the activity goes live. This sits alongside, and is
  checked at the same time as, the existing pre-publish QC test above ("could a teacher mark this from
  the PDF alone?") — a simulation must pass both, not just one.
- **This is now a required step in the authoring workflow (Section 11), not optional polish.** When
  designing a new teacher-marked question, write the question wording, the `markingScheme`, and the
  rubric `levels` together, as one unit, and explicitly check they describe the same assessment before
  moving on — the same discipline already required for `learningFocus`/`orient.successCriteria`/
  `assessmentMode`. A simulation is not assessment-ready if its student question, analytic mark scheme,
  rubric descriptors, mark-source mapping and final scoring structure don't all describe the same
  assessment — treat a mismatch found at this stage exactly like a missing `learningFocus`: it blocks
  going live.
- **Whole-library audit status (2026-09-18):** every existing simulation's Explain/Apply question wording
  was checked against its `markingScheme` and rubric `levels` for this exact mismatch and corrected where
  found, alongside `sim-mission-blue-planet`'s reference fix above.

**Consolidated evidence-generation standard — release-blocking checklist (agreed 2026-09-18).** The
rules above and elsewhere in this section add up to one standard, established piece by piece across
several amendments. This checklist exists so a future session (or Diego) can verify compliance in one
place instead of piecing it together from prose written on different days. Every point below is
already normative elsewhere in this file — this section adds no new rule, it only indexes them. A
simulation is not release-ready, existing or new, unless **all** of the following are true:

1. **The teacher/marker PDF is self-contained enough to mark without opening the simulation.** Test:
   *"could a competent teacher who has never seen this simulation mark the student's work accurately
   and consistently using only this PDF?"* — the original pre-publish QC test, above.
2. **In Assessed Mode, the student receipt and the teacher/marker PDF stay two separate documents.**
   The receipt (`buildStudentPDF`) never carries `markingScheme`/rubric `levels`/`source`; only the
   separate, `?teacher=1`-gated teacher PDF (`buildPDF`) does — see the config.json/marking.json split
   amendment, above.
3. **Student-facing guidance never reveals detailed, answer-bearing marking criteria before
   submission.** Every non-auto rubric criterion shows only a generic `studentHint` in `config.json`;
   the analytic `markingScheme` (with its `accept`/`insufficient`/`dependsOn`) and the rubric's
   content-specific `levels`/`source` live only in `marking.json` — see the same split amendment.
4. **Every holistic criterion defines every available mark level**, 0 through its max, with no gaps —
   see the level-descriptors amendment (2026-09-08) and its 2026-09-18 reinforcement, above.
5. **Every mark has one clear, named source and is never double-counted.** Every non-auto rubric
   criterion's `source` states in plain English exactly which question's marks it equals one-to-one, or
   that it is scored holistically and never overlaps other criteria's marks — see the `source` amendment
   (2026-09-17/18), above.
6. **All evidence needed for marking is exported in full and never truncated.** No PDF table (trial
   data, evidence values, written answers) may cut text off with a fixed-character limit — wrap it
   instead, as `drawTrials()` now does — see the "never truncate" amendment, above.
7. **Minor spelling, punctuation or grammar errors only cost a Communication mark when they actually
   interfere with meaning or clarity** — never penalise a language slip on its own when the
   scientific/academic communication is still clear. Already stated in the level-descriptors
   reinforcement (2026-09-18), above; restated here because it is easy to miss inside that paragraph.
8. **The question, its `markingScheme`, and its rubric `levels` all describe the literal same
   assessment** — no extra requirement introduced only in the rubric, no analytic point dropped from
   the summary descriptor, no mark awarded for something the question didn't reasonably ask for. Test:
   *"if a teacher reads the question and then the marking scheme, do the marks reward exactly what the
   student was asked to do?"* — the alignment amendment, immediately above.
9. **This standard applies to every existing simulation and every new simulation created from now
   on** — not a one-off fix to whichever activity prompted it. Confirmed by the whole-library audits
   recorded against each amendment above; a newly built activity must be checked against every point
   in this list before its `status` flips to `"live"` (Section 11), the same standing as a missing
   `learningFocus`.

**Amendment — no JSON download (agreed 2026-09-09).** The engine builds a structured JSON payload internally (see `buildPayload()` in `engine/engine.js`) purely as the data model it renders the PDF from — it is never written to a file or offered as a second download. The reasoning: the PDF and JSON download to the student's own device (per Section 7, nothing leaves the browser), and the only file Diego actually receives back is the PDF a student chooses to upload to Learning Lab — the JSON companion file was an extra download that only ever reached the student, never the teacher, so a proper rubric with level descriptors belongs printed in the PDF itself (see the level-descriptors amendment below), not off in a file only the student can see. `generateEvidence()` calls `downloadBlob()` once, for the PDF only. The internal payload shape below is retained as documentation of what the PDF is built from — it is not a file format a student or teacher ever sees:

```json
{
  "activity_id": "ENV-M01-SIM02",
  "activity_version": "1.4",
  "attempt_id": "unique-id",
  "student": "name",
  "course": "Environmental Science",
  "pathway": "US Pathway",
  "module": 1,
  "activity_name": "pH Investigation",
  "simulation_url": "https://.../sim-1-ph-investigation/activity.html",
  "started": "2026-09-01T14:03:00",
  "completed": "2026-09-01T14:17:00",
  "simulation_results": { "samples_tested": 10, "data": ["..."] },
  "interaction_evidence": {
    "tests_performed": 13,
    "prediction_recorded_before_testing": true,
    "prediction_revised": true,
    "mystery_sample_attempted": true
  },
  "auto_marked": [
    { "question": "...", "student_answer": "...", "correct": true }
  ],
  "auto_marked_score": "4/4",
  "constructed_responses": [
    {
      "question": "Explain how your evidence supports your conclusion.",
      "response": "student's written answer",
      "marking_context": {
        "max_marks": 3,
        "expected_points": ["point one", "point two", "point three"]
      }
    }
  ],
  "rubric": { "knowledge_accuracy": 4, "use_of_evidence": 3, "reasoning": 2, "communication": 1, "total": 10 },
  "marking_instructions": "Mark the constructed responses using the rubric and expected points above. Accept scientifically valid alternative wording. Do not penalise spelling unless meaning is unclear. Return: total score, score by criterion, one strength, one correction, one next step. Keep feedback under 80 words."
}
```

**Visible rubric**: display the rubric criteria (not the hidden `expected_points`) at the bottom of the activity page itself, so the student can see how they're assessed before submitting. Keep `expected_points` and any auto-marked answer keys out of the visible interface — they exist only in the JSON/underlying code for marking.

**Amendment — level descriptors, not just a ceiling score (agreed 2026-09-08).** A rubric row that only states what full marks looks like doesn't tell the student what a 1, 2, or 3 out of 4 looks like, and doesn't tell the marker (human or AI) what to look for at each band — so every non-`auto` rubric criterion must carry a `levels` array: one entry per mark value from 0 up to `max` (`{ "marks": n, "descriptor": "..." }`), spelling out exactly what earns that score. `auto` criteria (Knowledge Check) don't need `levels` since the engine grades them directly. The engine renders these as a bulleted breakdown under each criterion, both in the on-page "How this is marked" card and in the evidence PDF's rubric section (`engine/engine.js`'s `buildEvidence` and `drawRubric`) — a criterion without `levels` still falls back to its old single `descriptor` line, so this is additive, not a breaking schema change. `_template/config.json`'s rubric is the worked example (3-4 mark bands with real descriptors); mirror the `es` block's `levels` by position, same as `rubric.criteria` itself. New activities must supply `levels` on every non-auto criterion — a single ceiling `descriptor` with no bands is now a policy miss, same status as a missing `learningFocus`.

**Honesty about security**: these are formative, low-stakes activities, not secure exams. Because everything runs client-side, a technically curious student could inspect the page source and find hidden answers. Never design around or claim that client-side answer keys are secure — that's simply not true, and the spec shouldn't pretend otherwise.

---

## 6. Accessibility and inclusive design — build into the shared engine, not per-activity

Because this is built once at the engine level, do this properly now rather than retrofitting it after dozens of activities exist. The shared engine must support:

- Full keyboard navigation (no interaction that requires only a mouse/touch)
- Labelled form controls and sufficient color contrast throughout
- No interaction or meaning that depends solely on color
- Adjustable text size and a dyslexia-friendly font toggle
- Adjustable background tint/overlay options (supports students sensitive to bright white backgrounds or visual stress)
- A "reduced motion" toggle that turns off non-essential animation
- No flashing or strobing content anywhere (hard rule — full stop)
- Optional text-to-speech for instructions and questions, using the browser's built-in speech synthesis (free, client-side, no server needed)
- Responsive layout that works on laptop, Chromebook, and tablet
- Instructions broken into short, clearly sequenced steps rather than dense paragraphs
- Adjustable pacing — no interaction that penalizes a student for taking their time, and clear visible progress so a student always knows what's next
- A non-simulation fallback or simplified path where a given interaction (e.g. fine drag-and-drop) would be hard for a student with limited motor precision

Put these controls in a small, unobtrusive settings panel (`engine/accessibility.js`) that appears identically on every activity, so a student sets their preferences once per device rather than per activity.

**Hard rule — anything that can make sound must be silenceable with a button reachable at the point
of use, not just from the accessibility panel (agreed 2026-09-18).** Diego, after finding no way to
stop a bonus game's audio mid-play: "ensure all things that make sounds can be silenced with a
button." Read-aloud (browser speech synthesis) is the only thing on this site that ever makes sound —
muting it IS muting everything. `engine/accessibility.js` exports `setTTS(on)` for exactly this: any
module that could make sound imports it and shows its own always-visible mute toggle, right in its own
UI, rather than requiring the student to find and open the separate accessibility panel. Both
`engine/arcade.js` and `engine/quest3d.js` do this (`.arcade__mute` / `.quest__mute` in each game's
foot row) — copy this pattern for any future sound-capable feature. The accessibility panel's own
"read aloud" checkbox stays in sync automatically (it rebuilds from current prefs every time it
opens), so muting from a game and muting from the panel are always the same one switch.

**Amendment - reading-support options for visual stress / Irlen-type light sensitivity and other reading difficulties (built 2026-11-23, `engine/accessibility.js`, v13).** The panel now offers: 11 background colours (the original 5 plus rose, peach, yellow, mint, aqua, lilac, because the colour that helps is individual); reading spacing (Normal / Roomy / Extra roomy: letter, word and line spacing, left-aligned text); a "Clear plain font" (Verdana-style) alongside the dyslexia-friendly Atkinson Hyperlegible font; and a Reading ruler that dims the page except a band following the pointer, finger or keyboard focus. Extra styles are injected by `accessibility.js` itself so one version bump reaches every page. Be honest in wording: these are widely used reasonable adjustments, not a treatment; the evidence for coloured overlays and dyslexia fonts is mixed, spacing and a ruler help many readers. Never claim they cure anything.

---

## 7. Data and privacy

Student names, answers, and results **never leave the browser** — no server, no database, no data sent to GitHub. Everything happens client-side: the simulation runs in the browser, JavaScript grades the objective questions, JavaScript generates the PDF/JSON. GitHub hosts the learning experience only; the school's LMS is the system of record for student evidence, via the PDF the student uploads there themselves.

Autosave activity progress locally (so a refresh doesn't lose work), but store the minimum needed — no email addresses, no school IDs, no unnecessary personal information. Provide a clearly visible "Clear saved work" option after the evidence has been exported.

**Amendment — Primary Enrichment class records (agreed 2026-09-07 — the one disclosed exception to "never leave the browser").** Every Primary Enrichment activity (`primary/primary-enrichment/`) already sends a first name and a live score to Firebase for the shared live leaderboard during the session (Section 3's sibling live-session format). As of this amendment, when a student reaches the activity's final "done" screen, its first name, activity, score, max score and percentage are additionally written to a permanent `enrichment-history` archive via `recordCompletion()` in `_shared/live-wall.js`, so Diego can review class results afterward at the hidden `primary/primary-enrichment/admin/` page. This is deliberate and disclosed — every Primary Enrichment activity's footer says so explicitly — and stays scoped to Primary Enrichment only; every other course on the site keeps the original "never stored anywhere" behaviour unchanged. Read access to `enrichment-history` is restricted by the database's Security Rules to Diego's own signed-in account (Firebase Auth, email/password); writes stay open so a student's browser never needs to sign in to record its own result. A new Primary Enrichment activity should call `recordCompletion(track, {...})` once when it reaches its done stage and update its footer text to match the disclosure above — see `sim-probability-dice-lab` or `sim-cause-and-effect` for the pattern.

**Amendment — automatic Google Drive sync (agreed 2026-09-08).** The admin page also mirrors `enrichment-history` into a "Discovery Lab" folder in Diego's own Google Drive, automatically, whenever he has the admin page open — see `_shared/drive-sync.js` and `_shared/google-drive-config.js` (same fill-in-the-config pattern as `firebase-config.js`). This is the **one disclosed exception to "everything vendored, no CDN"** (Section 10's engineering decisions): Google Identity Services' OAuth script (`https://accounts.google.com/gsi/client`) only works loaded live from Google's own origin — it cannot be vendored — and is loaded only on this one hidden, unlinked, `robots.txt`-disallowed admin page, never on any student-facing page. The requested scope is `drive.file` (this app can only ever see files it created itself, nothing else already in Diego's Drive).

---

## 8. Amendment workflow (how we'll keep improving this together)

After an activity is live, I'll sometimes send you its link plus feedback a student gave me (e.g. "add a mystery sample at the end," "make the graph interactive"). Because content lives in that activity's own folder, these changes should be isolated — edit that activity's files, bump its `activity_version`, commit, done. The shared engine and every other activity should be unaffected. Same applies to tweaking a rubric, renaming a module, or adjusting a question — small, targeted commits, not full rebuilds.

---

## 9. What to do first

1. Confirm what GitHub access you actually have and flag anything missing (see Section 0).
2. Scaffold the repository: the folder structure above, the shared engine (`style.css`, `engine.js`, `accessibility.js`), `data/subjects.json` with the pathways/subjects I'll confirm, and a home page with subject tiles (placeholders marked "coming soon" are fine for anything not built yet).
3. Build **one reference implementation** end-to-end against this entire spec: the pH Investigation activity (US Pathway → Environmental Science → Module 1). This is the activity that proves the architecture works before we build anything else.
4. Deploy via GitHub Pages and confirm the live URL.
5. Then stop and wait for me — I'll review the reference implementation, we'll adjust anything that isn't right, and only then start sending you new topics/slides one at a time.

Do not build additional activities beyond the one reference implementation until I've reviewed it.

---

## 10. Confirmed decisions (agreed 2026-09-02 — supersedes anything above that conflicts)

**Project name:** Discovery Lab. Repo `discovery-lab`, public, GitHub Pages.
The school's own LMS is called *Learning Lab* (CGA School). Discovery Lab is deliberately a
sibling name, not a copy: Learning Lab is where work is **submitted**, Discovery Lab is where
work is **done**. Never brand this site "Learning Lab".

**Site structure** (confirmed 2026-09-02, replacing the example structure in Section 2).
`data/subjects.json` holds ONE recursive tree. Every node has `id`, `name`, `type` and
`children`; node ids are folder names, so the URL mirrors the JSON exactly:

- **Primary** (ages 7-11) → Science · Spanish · Computer Skills
- **Secondary** (ages 11-18)
  - **US Pathway** *(US System)* → Biology · Spanish · Computer Skills
  - **A-Level Pathway** *(British System)* → Lower Secondary Stage 1 · Lower Secondary Stage 2 ·
    Pre-IG Stage 1 · Pre-IG Stage 2 · IGCSE Biology · A-Level Biology

Primary and Secondary are the two front doors on the home page; the pathway choice only
appears inside Secondary. Depth is not fixed - the renderer walks whatever tree it is given,
so a course can gain modules and simulations without any engine change.

**Environmental Science and the pH Investigation were examples in the original brief only.**
They are not part of this site. Section 9's reference implementation is superseded: the first
real activity will come from a topic Diego sends.

**Navigation is generated, never hand-written.** After editing `subjects.json`, run:

```
python tools/build-nav.py
```

That regenerates an `index.html` shell for every non-simulation node and reports folders whose
node has been removed from the tree (it never deletes anything itself, because activity folders
share those directories).

**Amendments to Section 3 — question budget.** As originally written the counts don't close:
Predict + Explain + Apply + 3–5 Knowledge Check = 6–8 against a stated cap of 5–7, and a free-text
Predict would make three constructed responses against a stated cap of two. Resolved as:

- **Predict is always a structured response** — multiple choice, rank-order, or slider. Never prose.
  It still auto-marks as `prediction_recorded_before_testing` and `prediction_revised`.
- Knowledge Check is **3–4** items. Total marked items **6–7**. Constructed responses **exactly 2**
  (Explain, Apply).

**Amendment to Section 3 — "always different" is enforced by data, not memory.** Every simulation
entry in `subjects.json` carries a `mechanic` field drawn from the `mechanics` list at the top of
that file. Before designing a new activity, query which mechanics are already used in that module
and pick an unused one. Do not rely on recall.

**Amendment to Section 5 — export integrity.** The JSON is generated client-side and is therefore
editable by the student before it reaches the tutor. Both PDF and JSON carry a short shared
checksum so an edited pair visibly disagrees. This is **tamper-evident, not tamper-proof**, and must
never be described more strongly than that — to the student, the tutor, or in any documentation.

**Engineering decisions:**

- **No build step, no npm.** Plain ES modules. Any activity is editable by opening one file.
- **Everything vendored, nothing from a CDN** (`engine/vendor/`). School wifi filters block CDNs,
  and vendored code still works years from now when a CDN path 404s. **Exception (agreed
  2026-09-21):** a page Diego designs entirely himself in another tool (so far: Gemini) and hands
  over as a complete, finished HTML file, with an explicit instruction to upload it as-is, is
  uploaded verbatim — CDN links, external fonts and all — with no redesign, restructuring, or
  "porting into the architecture" by Claude. Diego was explicit after two earlier attempts at
  this got progressively rejected: "I don't want you, Claude, to design that... I would like to
  see the HTML as it has been designed by Gemini." This is a deliberate, informed tradeoff on his
  part (the resulting page will not render, or will render unstyled, on a network that blocks
  CDNs) — flag that once when it's relevant, then upload the file exactly as given and stop.
  Reference instance: `secondary/us-pathway/high-school/environmental-science/guide-revision-guide/`
  is a single self-contained HTML file (Tailwind CDN + FontAwesome CDN + Google Fonts), uploaded
  byte-for-byte. This exception is scoped to pages Diego hands over complete and finished — it is
  not a general license to reach for a CDN in a normal built simulation, which still follows every
  rule in this file as before.
- **PDF via jsPDF** with a hand-written layout function. Never `window.print()`.
- **`simulation_url` is computed at runtime** from `window.location` — never hardcoded, so a custom
  domain later breaks nothing.
- **Engine assets are version-stamped** (`engine.js?v=…`). GitHub Pages caches hard and would
  otherwise serve students stale code after an amendment.
- **localStorage is keyed by `activityId` + `version`**, and saved work from an older schema is
  discarded gracefully rather than crashing the page.
- **Age band is a design token** (`data-age-band="primary|lower-secondary|secondary|advanced"`),
  not per-activity styling. It retunes type scale, density, language, and motion.
- **`_template/`** holds the known-good activity skeleton. New activities start there, never by
  copy-pasting an existing activity.

**Amendment to Section 5 — every evidence PDF carries a live link and a learning-focus intro
(default, built into the engine; agreed 2026-09-03).**

- **A clickable link to the live activity.** The PDF's top banner has an "Open the live activity ->"
  hyperlink, and the foot repeats it as a clickable "Simulation link:". Both are real jsPDF
  `textWithLink` annotations pointing at the runtime `simulation_url`, so a parent, tutor or head of
  department can open the actual simulation straight from the PDF — not just read a static record.
- **An "About this activity" section** — one high-quality paragraph plus a "Skills practised" chip
  line. It names both the **skills** developed (critical thinking, creativity, mathematical, digital
  literacy, communication, analytical, research, scientific enquiry…) and the exact **curriculum
  content** practised, tied to the named course and module, so school leadership and educators can
  see at a glance why the activity is meaningful. It comes from `config.learningFocus =
  { skills:[...], summary:"one paragraph" }`, **required in every new activity** (it is in
  `_template/config.json`). Write it so it genuinely sounds impressive and is accurate — never
  generic. It also rides in the JSON export as `learning_focus`.

**Amendment to Sections 2 & 11 — navigation snapshots (default, nav-level; agreed 2026-09-03).**

- **Keyword snapshots.** Any node in `subjects.json` may carry a `keywords` array (3–5 short terms).
  They render as chips on that node's tile, so opening a course shows at a glance what each term or
  module contains. Add and extend these as a course fills out over time.
- **Simulation thumbnails.** A `simulation` node may carry `thumbnail` (a filename inside the
  activity folder, e.g. `"thumbnail.gif"`). It renders as a moving preview at the top of the tile:
  a short, **seamlessly looping** GIF of the activity's most eye-catching moment (for the Seed
  Germination Lab, the rotating 3D germination chamber). Generate it with the capture tool rather
  than by hand:

  ```
  python tools/make-thumbnail.py           # starts the capture + encode server on :8777
  # then open in any browser (the in-app browser is fine):
  # http://localhost:8777/tools/capture/<harness>.html?out=<path-to>/thumbnail.gif
  ```

  The harness renders the real 3D scene and orbits the camera a full 360° (last frame meets the
  first, no seam); Pillow encodes the loop and writes the GIF to the activity folder. Copy
  `tools/capture/germinator.html` as the pattern for a new activity's own scene. Keep thumbnails a
  few hundred KB. Only the finished GIF is committed (`tools/capture/_frames/` is git-ignored).

**Commit identity:** Diego Urrutia Guevara <duguevara@gmail.com>

**Still to confirm:** logo asset and the PDF footer line (currently placeholder).

---

## 11. How Diego requests a new simulation

**One new chat per simulation**, opened at the `discovery-lab` folder so this file loads
automatically. He will not repeat the architecture — it is all here.

What he sends is deliberately minimal: a slide screenshot, a PowerPoint file, or one line
("photosynthesis limiting factors, Pre-IG Stage 2"). **Design everything else yourself** —
the mission, the mechanic, the questions, the real-life hook, the rubric. Do not ask him to
spec it. Ask only if the course or age band is genuinely ambiguous.

**Mandatory pre-flight checklist — run through this BEFORE writing any code, every time
(agreed 2026-09-28, non-negotiable).** Diego has now had to give the same categories of
feedback more than once across different simulations — a scene too basic/flat, a click that
silently does nothing, a drawing standing in for a real photo — each one gets fixed and folded
into this file as a dated amendment (§12's standing dual-apply rule), but the point of doing
that is so it is never needed again, not so there is a longer document to half-remember. His
own words: *"I wouldn't like to have to give you this sort of feedback... every time I give you
feedback, you should check your internal instructions so that future simulations contain all of
that."* From now on this is a literal checklist, consulted before the first line of a new
activity is written, not background knowledge recalled from memory:

- **Every 3D scene has real texture/particle/starfield dressing and continuous idle motion** —
  never flat-shaded primitives (`MeshBasicMaterial`/`MeshStandardMaterial` solid colours) floating
  in an empty background. See §4's Gizmos/CK-12 visual bar and §12.7's `makeStarField()`/
  `makeNoiseTexture()`/`makeGlowTexture()` pattern.
- **Every photographable real object gets a real, licence-verified photo** — never an SVG
  illustration or emoji standing in for one. See §4's real-photo and CRITICAL visual-manipulatives
  rules, and §12.4/§12.6's "real photo, never an emoji, as the fix" reinforcement.
- **Every click path — correct or wrong — gets an immediate, in-place visible reaction.** Nothing
  in the interface should ever silently do nothing when tapped. See §4's interactivity-density
  amendment.
- **Every simulation has its mandatory bonus round**, built from a mechanic this course (and the
  last few simulations sitewide) hasn't just used. See §4's Bonus Game Mechanic Library and §12.5's
  "don't default to arcade.js/quest3d.js just because they already exist" correction.
- **Investigate has at least three separate hands-on moments where something visibly moves**, on
  top of the bonus round. See §4's four-moments floor.
- **Every arcade/quest/bonus-round item that represents a real object actually renders an `img`**,
  checked by mounting the round and looking at a screenshot mid-play — not assumed from the code.
  See §12.5/§12.6.

This list is an index into standing rules already written out in full elsewhere in this file —
re-read the specific dated amendment for anything you're unsure how to apply, don't guess from
the one-line summary here. Confirm each point explicitly before calling a new activity's
Investigate stage or bonus round finished, the same discipline already required for
`learningFocus`/`orient.successCriteria` before publishing (§13). When Diego relays feedback that
falls into a category already on this list, that is a signal the checklist was skipped or
under-applied on that build, not just a normal amendment to log — treat it accordingly.

**Steps for a new activity:**

1. Read `data/subjects.json`. Find the course node he named.
2. Check the `mechanic` of every existing simulation in that course. **Pick one not yet used
   there** — the `mechanics` list at the top of that file is the menu. This is the "always
   different" rule, and it is a lookup, not a memory.
3. If the course has no suitable module yet, create one. He does not need to name modules;
   infer a sensible one from the topic and tell him what you created.
4. Add the module and simulation entries to `subjects.json`, including `mechanic`, `ageBand`,
   `version`, `questionCount`, `minutes`, `thumbnail: "thumbnail.gif"`, and `status: "coming-soon"`.
   Give the term/module a `keywords` snapshot (3–5 terms) if it does not have one yet.
5. Build the activity in its own folder: `activity.html` + `config.json` + `marking.json`. Start from
   `_template/` (which now has all three). `config.json` is public/student-facing — never put
   `markingScheme`/`accept`/`insufficient`/`dependsOn`/rubric `levels`/rubric `source`/
   `markingInstructions` there. That marker-only data goes in `marking.json` instead (see Section 5's
   assessment-security amendment). Write its `learningFocus` (skills + one strong paragraph) — it is
   required. **Never edit the shared engine for a content change.** Include a bonus round — check which genre
   (arcade via `engine/arcade.js`, or realistic 3D via `engine/quest3d.js`) the other simulations in
   this same course used last and build the other one (Section 4's alternation amendment — same
   lookup discipline as `mechanic` below). Reuse the activity's own real photos as the flying/placed
   items where it has them; it is optional/skippable for the student but not optional for you to
   build. If the science-method fields apply (Section 14), set
   `orient.scientificObservation`/`scientificQuestion` in config so the method chip strip renders.
6. Generate the looping `thumbnail.gif` with `tools/make-thumbnail.py` (see Section 10) — a
   seamless orbit of the activity's most striking moment.
7. Flip that simulation's `status` to `"live"` only once `activity.html` actually works.
8. Run `python tools/build-nav.py`.
9. Commit, push, verify the live URL, and give him the direct link to the activity.

**For amendments to an existing activity** he will send its link plus feedback. Edit only that
activity's folder, bump its `activity_version`, commit, push. Nothing else should change.

---

## 12. External simulation recommendations

Any node in `subjects.json` may carry a `resources` array of third-party simulations Diego
recommends. They render below his own activities in an "Also recommended" section.

**They must stay visually and semantically distinct from Discovery Lab activities.** Dashed
border, signal colour rather than accent, `target="_blank"`, and an explicit note that they
produce no learning evidence. A student must never mistake an external link for a marked
activity.

**Entry shape:**

```json
{
  "title": "Natural Selection",
  "source": "PhET · University of Colorado",
  "url": "https://...",
  "practises": "what the student actually does — one sentence",
  "teaches": "what they take away — one sentence, aimed at the misconception",
  "added": "YYYY-MM-DD"
}
```

**When Diego sends a link:** open it in the browser and read it — PhET and similar are
JS-rendered, so WebFetch returns an empty shell. Pull the real learning goals off the page,
then write `practises` and `teaches` **pitched at that course's level**. Pre-IG Stage 1 is
roughly UK Year 9 (ages 13-14); IGCSE is 14-16; A-Level is 16-18; Primary is 7-11. The second
line should aim at the idea students usually get wrong, not restate the topic.

Never add a link without opening it first. Run `python tools/check-links.py` afterwards, and
occasionally thereafter — external links rot, and a dead link on a course page is worse than
no link at all.

---

## 13. CGA lesson policy — the Da Vinci standard (SCHOOL POLICY — mandatory for every simulation)

CGA policy for "Creating Engaging Da Vinci Lessons". This is **school policy, not a preference**:
every simulation must satisfy it. Reference image: `docs/policy/cga-da-vinci-lessons.png`.

**The eight qualities (the wheel).** Every activity must visibly deliver all eight:

- **Interactive** — the student manipulates something real, not clicks through slides.
- **Student-centered** — the student drives; the activity responds to what they do.
- **Purposeful** — every stage earns its place against the objective; no filler.
- **Responsive to student needs** — feedback adapts to the answer; accessibility panel always present.
- **Connected to course goals** — explicitly tied to the course, not free-floating content.
- **Student actively thinks** — Predict and Explain force reasoning before and after.
- **Student actively practices** — the Investigate stage is genuine practice of the skill.
- **Student actively applies skills** — the Apply stage transfers the skill to a new context.

**Clear learning objective (top banner) — REQUIRED, and it was not in the original spec.**
Every activity opens with an explicit, single learning objective. The "Orient" mission stays,
but it now sits *underneath* a stated objective — a motivating mission is not a substitute for
a clear objective.

**The Orient panel must answer all four (bottom banner):**

1. **What** they are learning (the objective, in student language)
2. **Why** it matters (the real-life hook — already required by Section 3)
3. **How** it connects to the course (name the course/module link explicitly)
4. **What success looks like** by the end — visible **success criteria**. This was NOT in the
   original spec and is now mandatory. Show 2-3 "by the end you will be able to…" statements the
   student can check themselves against before submitting.

**How this changes the fixed sequence.** The sequence is unchanged, but the opening stage is now:

**Orient (Objective · Why · Course link · Success criteria) → Predict → Investigate → Record →
Explain → Apply → Knowledge Check → Generate Learning Evidence**

The success criteria also go into the JSON export (`success_criteria` array) so the marking AI can
check the work against the same bar the student saw. Keep them plain and student-facing; they are
not the hidden `expected_points`.

**Decided 2026-09-03 — BOTH a success-criteria list AND a visible rubric.** They are not the
same thing and both are required on every activity:

- **Success criteria** = student-facing "by the end you will be able to…" statements (2-3),
  shown in the Orient panel and exported to JSON as `success_criteria`. What the student aims for.
- **Rubric** = how the marks are split, shown on the Evidence stage and exported as `rubric`.
  How the work is scored.

**Diego does NOT write the learning objective or success criteria.** Infer them from the course
level and what the content sets up for the student's later study, then write them in plain,
age-appropriate language. Config keys, all under `orient` in config.json:
`objective` (one sentence), `courseLink` (names the course/module and what it leads to),
`successCriteria` (array of 2-3 plain "you will be able to…" lines). The engine renders all three
automatically and omits any that are absent — but absent is a policy miss, so supply all three.

Pitch all four Orient answers at the activity's age band — a single sentence each for Primary,
slightly fuller for A-Level.

---

## 14. Scientific-method standard for science simulations (agreed 2026-09-07 — mandatory for every science simulation going forward)

The goal is not a simulation where students click buttons and watch outcomes. Students must
think, predict, test, record evidence, explain, evaluate and reflect — the simulation should make
the student's thinking visible. This extends the fixed sequence in Section 3 with two stages that
were missing: a hypothesis before the experiment, and evaluation/reflection after the conclusion.

**Use the scientific method as the recurring structure wherever the topic fits it:**

1. **Observation or context** — give the student something meaningful to notice first; they
   record an observation in their own words before anything is explained to them.
2. **Scientific question** — present or help the student formulate the question the investigation
   will answer.
3. **Hypothesis** — written *before* running the experiment, in "If..., then..., because..."
   form. Require a reason, not only a prediction.
4. **Prediction** — where useful, a structured (never free-text — see Section 3's Predict rule)
   forecast of what they expect to observe/measure, before interacting with the simulation.
5. **Experiment** — the student manipulates the simulation, never watches it run passively. Where
   appropriate, make explicit: independent variable, dependent variable, controlled variables,
   fair testing, repeated trials.
6. **Results** — the student collects evidence (tables, measurements, observations, graphs) —
   never handed the result automatically.
7. **Analysis** — interpret the evidence: what pattern do you see, why did this happen, what
   evidence supports your answer, how does this compare with your hypothesis, what would happen
   if a variable changed.
8. **Conclusion** — answer the original scientific question using evidence; state whether the
   evidence supported the hypothesis and why.
9. **Evaluation and reflection** — student ownership of the learning: what did you learn, how
   confident are you in your conclusion, what would make the investigation more reliable, what
   would you investigate next, what do you still find difficult.

**Updated fixed sequence for science simulations** (supersedes Section 3's sequence for science
only — other subjects keep Section 3's sequence unchanged):

**Orient (Objective · Why · Course link · Success criteria) → Observation → Question → Hypothesis
→ Prediction → Experiment → Results → Analysis → Conclusion → Evaluation/Reflection → Knowledge
Check → Generate Learning Evidence**

Do not force every topic into an artificial lab experiment. Where modelling, classification, data
interpretation, or systems thinking fits the topic better, adapt the structure but keep the same
principle: question → prediction → active investigation → evidence → analysis → conclusion →
reflection.

**Cross-cutting requirements, checked on every science simulation:**

- The student does most of the thinking and deciding — never passive clicking, scrolling, or
  watching.
- Include higher-order thinking questions, not only recall.
- Several visible checks for understanding *during* the investigation, not only at the end
  (consistent with [[discovery-lab-interactivity-density]]).
- Feedback after important responses names what was strong, what needs improvement, and what to
  think about next — not just right/wrong.
- Where practical, later questions or scaffolding adapt to the student's earlier responses.
- Age-appropriate scientific vocabulary, used consistently, so repeated use across simulations
  makes the scientific method itself familiar.

**Evidence export additions.** The PDF (Section 5) must show the student's own responses as
evidence of thinking, not a completion certificate. In addition to the existing PDF/JSON content,
include explicitly: scientific question, hypothesis, predictions, experimental choices
(independent/dependent/controlled variables where used), results/data, graphs or tables where
relevant, analysis, conclusion, and evaluation/reflection. JSON export gains a `scientific_method`
block carrying these fields (`observation`, `question`, `hypothesis`, `predictions`, `variables`,
`results`, `analysis`, `conclusion`, `reflection`) alongside the existing `success_criteria` and
`rubric`.

**Review checklist — apply this to every science simulation, existing or new:**

- Is the student investigating or merely interacting?
- Is the student producing evidence of thinking?
- Is there a clear progression from question → evidence → conclusion?
- Does the student explain *why*, not merely state *what* happened?
- Is there formative assessment throughout, not only at the end?
- Does the student finish by reflecting on their own understanding?

This is the CGA Teaching Excellence rubric's "Excellent" bar in practice: student-driven inquiry,
higher-order thinking, continuous formative feedback, and students owning their progress — it maps
directly onto Section 13's eight qualities and does not replace them.

**Amendment — the expanded 10-stage scientific-method sequence, real Observation and Question
stages, hard rule going forward (agreed 2026-09-17, corrected and finalised 2026-09-18).** Diego,
after playtesting twice: the `observation`/`question`/etc. fields above were being captured for the
evidence PDF but never actually shown to the student, then a first fix only added a decorative chip
strip alongside still-generic stage names — both rejected. **This is the final, standing structure.
It is a hard rule for every new science simulation from now on**, in every future chat, not a
one-off: "whenever I open a new chat... whenever you design new simulations, please, everything I am
saying here, keep it as part of your rules."

The stage sequence for any activity that opts in (`config.question` is present — see below) is:

**Orient → Observation → Question → Hypothesis → Experiment → Record → Explain → Apply → Check →
Evidence**

- **Orient** — unchanged, stays first.
- **Observation (new)** — a genuine activity, never a wall of text: the student explores something
  real (real photos, a diagram, a scene) and notices details for themselves, via
  `simulation.observation(host, sim)` — the same optional-hook pattern as `simulation.orient`/
  `simulation.investigate`. See `sim-vertebrate-sorting-lab` (tap-to-reveal notices on two real,
  misleading animal photos) and `sim-seed-germination-lab` (tap-to-reveal notices comparing two seed
  species) for the reference pattern: real assets the activity already has, a handful of tap-to-reveal
  "notice something" chips, no grading.
- **Question (new)** — the student actually identifies the scientific question this investigation
  answers (a multiple-choice pick among plausible and implausible questions, via `config.question` —
  engine-built generically with the same `makeQuestion` machinery as Predict, non-graded). Never a
  question the student just reads; they have to recognise/select it themselves.
- **Hypothesis** (renamed from Predict) — its own stage content is unchanged (the structured
  mc/multi/numeric/slider forecast), but **always explicitly states, at the top, that a hypothesis is
  an educated guess** (`hypothesis.lede`/`hypothesis.note` in `engine/i18n.js`, shown instead of the
  generic predict copy).
- **Experiment** (renamed from Investigate) — content unchanged; the mechanic already is the
  experiment.
- **Record, Explain, Apply, Check, Evidence — deliberately NOT renamed.** Diego was explicit: "Record
  is fine... Explain is fine. Apply is fine. Check Evidence is fine." Only Predict→Hypothesis and
  Investigate→Experiment are relabelled. (Record's own content should still surface the word
  "Result(s)" somewhere in what it shows — the auto-logged trial table already effectively is the
  results — but the stage label itself stays "Record".)

**Mechanism (`engine/engine.js`):** `BASE_STAGE_IDS` (8 stages) is the sequence every activity built
before 2026-09-18 already runs on — untouched, unchanged, forever, unless Diego asks otherwise.
`EXPANDED_STAGE_IDS` (10 stages) is the sequence above. Which one a given activity gets is decided by
`hasExpandedMethod = !!config.question` — **this is the opt-in switch**, deliberately a NEW field
distinct from the old `scientificObservation`/`scientificQuestion` presence check, precisely so
activities that already had those fields before this amendment (`sim-five-kingdoms-sorter`,
`sim-mrs-c-gren-life-scanner`, `sim-cell-structure-detective`) do **not** silently pick up the
expanded sequence — confirmed unaffected. `config.orient.scientificObservation`/`scientificQuestion`
still render visibly on the Orient stage itself regardless of which sequence is active (unchanged from
the first fix).

**Nomenclature, everywhere in Discovery Lab (Diego, 2026-12-14, standing rule):** **Observation** means only the
noticing that happens BEFORE a question is asked (we notice something, wonder, ask). Data gathering after the
hypothesis is called **Investigate** (Spanish: Investigación), never "Observations". Any step list, ordering game,
quiz item or explanation of the method runs: Observation, Question, Hypothesis, Experiment, Investigate, Analyze,
Conclusion, Evaluate.

**For every new science simulation going forward:** set `config.question` (mc, with the real question
as one option and 2-3 plausible-but-wrong distractors) and implement `simulation.observation(host,
sim)` — both are now required, the same standing as `learningFocus` or `orient.successCriteria`. A
science simulation without them is missing a required stage, not "using the simpler version."

**Why this matters pedagogically (Diego's own framing — worth preserving):** the goal is that as
students move through many different Discovery Lab simulations over time, the same named sequence —
Observation, Question, Hypothesis, Experiment, Result, Conclusion — repeats often enough that it
"gets really integrated in their cognitive structure," so they absorb *how to think scientifically*
as a byproduct of learning each activity's actual content. This sits alongside, not in place of, the
broader skill set every simulation should build — critical thinking, creativity, digital literacy,
research and communication skills among them — and alongside Section 4's gamification, which exists
to make sure all of this happens while the student is genuinely having fun, not just being drilled.

---

## 15. Bilingual site: English/Spanish (agreed 2026-09-07 — mandatory for every simulation going forward)

The whole site — navigation, chrome, the accessibility panel, and every activity — is bilingual.
A flag switcher (🇬🇧/🇪🇸) sits in the header next to "About Mr Guevara" on every page. Choosing a
language stores it in `localStorage` (`dl-lang`, per device) and reloads. Français/中文/العربية are a
later phase (Arabic in particular needs RTL layout work first) — do not attempt them without being
asked; English/Spanish is the current standing scope.

**The mechanism — `engine/i18n.js`:**

- `t(key, vars)` — the shared UI-chrome dictionary (stage names, buttons, toasts, PDF labels,
  accessibility panel). Add new engine-level strings here in both `en` and `es`, never inline.
- `pl(node, field)` — reads `<field>_es` off a `subjects.json` node or a `resources`/`featuredGame`
  entry when Spanish is selected, falling back to the English field if the `_es` sibling is
  missing. Never required to be present — an untranslated node just renders in English.
- `localizeConfig(config, lang)` — deep-overlays an activity's `config.es` block onto its English
  `config.json` (arrays of objects with an `id` merge by id — e.g. `knowledgeCheck`, `options`;
  everything else merges by index). Engine calls this once, right after fetching `config.json`.
- Importing `i18n.js` also self-wires the flag switcher into `.site-head__inner` and shows/hides any
  `data-lang="en"`/`data-lang="es"` element to match the current choice — this is how the hand-written
  bilingual markup on `index.html` and `about/index.html` works, no extra script tag needed beyond
  the import (nav.js and engine.js already import it, so activity and nav pages get it for free).

**What this means for a NEW simulation (mandatory, not optional):**

1. In `data/subjects.json`, give the new module/simulation entry `name_es`, `blurb_es`, and
   `subtitle_es`/`keywords_es` if the node has those fields. Keep it natural, age-appropriate
   Spanish — not machine-literal.
2. In the activity's `config.json`, add a top-level `"es"` block mirroring the translatable content
   (title, subtitle, course/pathway/module labels, `learningFocus`, `orient`, `predict`,
   `investigate`, `record`, `explain`, `apply`, `knowledgeCheck`, `rubric`). Leave `expectedPoints`
   and `markingInstructions` English-only — they are never shown to the student. `_template/config.json`
   carries a stub `es` block as the pattern to copy.
3. If the activity's own JS draws custom in-canvas text (hotspot labels, quiz copy, HUD strings —
   anything the shared engine doesn't render from config), add a small local helper at the top of
   that activity's `<script>`: `import { getLang } from ".../engine/i18n.js?v=1"; const L = (en, es)
   => getLang() === "es" ? es : en;` and wrap every such string in `L("English", "Español")`. This is
   scoped per-activity — never add activity-specific strings to the shared `engine/i18n.js` dictionary.
4. If the activity's own `activity.html` hand-writes a breadcrumb (older activities do; newer ones
   should just rely on the shared header), give it the same `data-lang="en"`/`data-lang="es"` pair
   pattern used elsewhere in the file.
5. Run `python tools/build-nav.py` as usual — the generated nav shells are already bilingual.

**Reference implementation:** `primary/computer-skills/primary-2-computer-skills/sim-basic-computer-hardware/`
is fully bilingual end-to-end (config, breadcrumb, and every in-canvas string) — use it as the
worked example when translating another activity. As of 2026-09-07 it is the only *existing*
activity translated this deeply; the other live activities have bilingual site chrome (header,
footer, nav, accessibility panel) but still need their `config.json` `es` blocks and in-canvas
strings done — treat that as backlog, not a blocker for new work.

---

## 16. External Simulation Activities — the standard workflow whenever Diego sends a link (agreed 2026-09-21, standing rule)

Diego will sometimes send a link to a third-party simulation (PhET and similar — see also
Section 12's "Also recommended" links) and ask for it to be added **as a proper Discovery Lab
activity that produces evidence**, not just a no-evidence recommendation. This is a **third,
distinct content type**, alongside a full built simulation (Sections 3-5) and a plain §12
external link:

| | Built simulation | §12 "Also recommended" link | **External Simulation Activity (this section)** |
|---|---|---|---|
| Where it lives | its own folder, full engine | an entry in a node's `resources` array | its own folder, `engine/external-activity.js` |
| Produces evidence? | Yes — full Interactive Learning Package | **No — explicitly, by design** | **Yes — auto-marked quiz + PDF** |
| Has a Knowledge Check? | Yes | No | Yes (mc/multi only) |
| Nav tile | normal simulation tile | dashed, signal-colour, "External" badge | normal simulation tile (it IS a real activity) |

**When Diego sends a link and says to add it as an activity (not just a recommendation), always
do the following — this is the standard, not a one-off:**

1. **Open the simulation and actually use it first.** Read what it teaches and, where the
   interface isn't obvious from documentation alone, click through it yourself (drag the
   controls, toggle the switches) so every quiz question and every "what to do" step describes
   something that is actually true of the simulation, not an assumption. This is the same
   discipline as §12's "never add a link without opening it first," extended to writing real
   assessment content about it.
2. **Give it its own folder**, sibling to normal simulations, inside the course/module Diego
   named (create the module the same way Section 11 describes if none fits yet). Copy
   `_external-template/` (`activity.html` + `config.json`) — fix the relative-depth `../` paths
   the same way `_template/` requires.
3. **Fill in `config.json`:**
   - `title`/`title_es`, `course`, `module`, `pathway`, `ageBand`, `theme`, `estimatedMinutes`.
   - `source` — the publisher/institution credit (e.g. `"PhET Interactive Simulations ·
     University of Colorado Boulder"`) — and `externalUrl`, the direct link Diego gave you.
   - `description` — one or two plain sentences: what the student sees and controls.
   - `whatToDo` — 3-5 concrete steps ("turn X off, see what happens," "drag the Y slider") that
     guide the student through the specific interactions the quiz will then ask about. Never
     generic ("explore the simulation") — name the actual controls.
   - `learningFocus` — same shape and same bar as the built-simulation `learningFocus`
     (Section 5's amendment): real skills plus one strong paragraph naming the exact curriculum
     content practised and why it matters, tied to the named course/module.
   - `knowledgeCheck` — **10 questions, `mc` or `multi` (select-all-that-apply) only** (agreed
     2026-09-21 — this activity type's question budget is deliberately larger than a built
     simulation's 3-4 Knowledge Check items, since it has no Predict/Explain/Apply stages at
     all — the whole assessment lives here). Every question must be objectively auto-markable —
     this activity type has no teacher-marking stage, precisely so a busy 1:1 tutoring session
     can generate graded evidence from a link in minutes. Mix `mc` and `multi` across the 10.
     Write real distractors, not giveaways, and a one-sentence `explain` on every question
     (shown after marking) that teaches the correct idea, not just states it. **Every question
     must be traceable to something you actually did in the simulation** — verify each one by
     clicking through the real controls yourself (see step 1) rather than writing what you
     assume the simulation does; if a control's effect is ambiguous or you can't confirm it
     (e.g. a subtle physics effect that doesn't visibly show in the simplified view), leave it
     out rather than guess.
   - **Amendment — questions test the concept and the learning journey, never the interface
     (agreed 2026-09-21, non-negotiable).** Diego: a question like "what does the Remove Salt
     button do?" or "which of these is a real checkbox in the simulation?" is testing whether the
     student can operate software, not whether they understand the science/subject. Every one of
     the 10 questions must instead test **what a student at this course/age level needs to know
     about the topic**, using the simulation as the evidence/context, not as the subject of the
     question itself. Concretely:
     - Ask what the simulation *demonstrates* about the concept ("why does a salt solution
       conduct electricity but a sugar solution doesn't — what does this tell you about how each
       one dissolves?"), never what a specific slider/button/tab is called or does.
     - Before writing questions, step back and ask: *if this simulation didn't exist, what would
       a textbook/curriculum question on this exact topic look like at this age band?* Write that
       question, then ground its distractors and its correct answer in what the student actually
       observed by using the simulation — the simulation is the evidence base for the answer, not
       the subject of the question.
     - **Check the simulation's own website for its stated learning goals, background reading, or
       teacher notes** (PhET's "About" tab has a "Sample Learning Goals" list, for example) —
       these are usually written in exactly the concept-level language a question should use, and
       are a better source to mine than the interface itself.
     - A quick self-test per question: could a student who has memorised the simulation's button
       layout but doesn't understand the underlying concept still get it right? If yes, rewrite
       it. Could a student who deeply understands the concept but has never seen this exact
       simulation still reason their way to the right answer from a description of what happened?
       If yes, the question is well-aimed.
     - This does not relax step 1's "verify every question against the real simulation" rule —
       the concept-level question still has to be grounded in something the simulation actually
       shows, not an assumption. It changes *what part* of that verified interaction the question
       is about: the science being demonstrated, not the control that demonstrated it.
   - An `es` block mirroring all translatable fields, same discipline as every other activity
     (Section 15).
4. **Add a `thumbnail`** — a simple static SVG badge is fine here (unlike a built simulation's
   looping GIF of its own 3D scene, there is no in-house scene to capture) — or omit `thumbnail`
   entirely if none is made; nav.js renders the tile fine either way.

**Visual design, built once into `engine/external-activity.js` (not per-activity — no content
change needed to get these) — fixed 2026-09-21 after the first instance shipped looking broken:**

- The page opens with a **dashed-border "portal" card** (`.ext-portal`) carrying a small hand-drawn
  rocket-through-a-ring SVG icon and an uppercase "External simulation" badge — visually distinct
  from a built activity's stages at a glance, on the same design logic as §12's dashed/signal-colour
  external links, but built as a real card with a title, description, credit line and the "Open the
  simulation" button, not just a link row. Never reuse the internal `.card` plain styling for this
  box — it must read as "you are about to leave Discovery Lab," not as another built-in stage.
- The **"What to do" steps** render as a numbered list with real circular number badges
  (`.ext-steps`/`.ext-steps__n`), matching the visual weight of a built activity's own Orient
  "How this works" steps — never a bare paragraph of squished numbers and text.
- The **"About this practice" card** (`.ext-about`) gets a tinted gradient background, a small
  icon (a lightbulb by default), and skill tags rendered as solid colour pill chips
  (`.ext-chip`), not plain text — it should read as a genuine highlight card, not a footnote.
- **This module (`engine/external-activity.js`) intentionally does NOT reuse `engine.js`'s
  `.steps-list`/`.lesson-brief`/`.dl-toast-host` classes** — those only exist inside
  `engine.js`'s own `injectEngineStyles()`, which this lighter module never loads. It carries its
  own small `injectExternalStyles()` with an `ext-`-prefixed class set instead. If a future edit
  to this file uses an engine.js-only class name without adding the matching CSS here, it will
  render completely unstyled (this is exactly the bug the 2026-09-21 fix corrected) — always
  verify a new class actually has CSS backing it in this file before using it.
5. **Add the `data/subjects.json` entry** as a normal `"type": "simulation"` node (it gets a
   normal tile, normal `status: "live"`/`"coming-soon"`, normal `questionCount`/`minutes`) with
   one addition: `"kind": "external"` — a marker for future tooling/reporting, not yet used by
   nav.js. **Do not set a `mechanic` field.** The `mechanics`/"always different" rule (Section 11)
   governs the interaction Discovery Lab itself builds; the interaction here lives on someone
   else's site and isn't part of that internal-variety count.
6. Run `python tools/build-nav.py`, then QA it live in the browser exactly like any other
   simulation (CLAUDE.md's standing QA rule): click every quiz option including wrong answers,
   check the auto-mark result, generate the evidence PDF, and open it to confirm the simulation
   link, credit, description, skills, and every question/answer/mark line are all present and
   correct.
7. Commit and push, and give Diego the direct link.

**The evidence PDF this produces (`engine/external-activity.js`'s `buildExternalPDF`) is a
distinct, shorter document type from the full "Discovery Lab Report"** (Section 5's hard rule) —
masthead reads "DISCOVERY LAB — EXTERNAL PRACTICE EVIDENCE," not "DISCOVERY LAB REPORT." It still
always includes, non-negotiably: the student's name, course/module/pathway, a clickable link to
the external simulation with its source credited, a clickable link back to the Discovery Lab
activity page itself, the "what this practises" description and skills (so a teacher or an AI
marker reading only the PDF understands the pedagogical purpose without opening either site),
every knowledge-check question with the student's answer, whether it was correct, and the marks
awarded, and a total auto-marked score as a percentage — everything Diego needs to enter a grade
into Learning Lab or hand the PDF to an AI marker for feedback, without opening the simulation
itself. Because every question is auto-marked, there is no separate `marking.json` and no
teacher/student PDF split (Section 5's Assessed Mode machinery) — the one PDF a student generates
already contains nothing but their own answers and objective marking, so there is nothing to hide
from them.

**Amendment - preview image behind the Open button (agreed 2026-11-25, standing rule).** Diego: show the most exciting moment of the external simulation so students get excited, with the "Open the simulation" button in the middle of it. `engine/external-activity.js` (v7) renders this when `config.preview` is set: a 16:9 (4:3 on phones) figure with the screenshot, a soft dark vignette and the button centred on it. Every new external activity must set `"preview": "preview.jpg"` and a descriptive `"previewAlt"`. Capture a real screenshot of the running simulation at its best moment (something moving, not a loading or empty screen), crop it, keep it under about 150 KB, save it as `preview.jpg` in the activity folder. Never use a stock image. Activities without `preview` still render the plain button, so older external activities are backlog: add a preview when next touching them.

**Reference implementation:** `primary/science/primary-2-science/physics/module-1-our-solar-system-and-beyond/ext-gravity-and-orbits-phet/`
(PhET's "Gravity and Orbits") — use it and `_external-template/` as the worked examples for the
next one.

---

## 12. Student/community feedback — always dual-applied (agreed 2026-09-23)

Diego: every piece of feedback he relays from a student is really feedback from the whole
community of people trying these simulations, and the goal is to co-create the library from all of
it, not just patch one activity in isolation. **From now on, every time Diego relays feedback on a
simulation, it gets applied twice, in the same pass:**

1. **Fix the specific simulation** the feedback was about, exactly as instructed.
2. **Extract the general, reusable lesson** and fold it into this CLAUDE.md as a standing
   instruction for every future simulation — not filed away as a one-off suggestion Diego has to
   remember to ask for later. If the lesson is genuinely new, add it under the relevant existing
   section (§3 Interactive Learning Package, §4 Visual/3D design, §5 Evidence export, §6
   Accessibility, etc.) as a dated amendment in that section's existing style, or as a new numbered
   entry here in §12 if it doesn't fit an existing section. Skip only the parts of a piece of
   feedback that are genuinely one-off content fixes with no generalizable lesson (e.g. "this one
   diagram's label is misspelled").
3. **When building any new simulation, check §12 (and the relevant dated amendments elsewhere in
   this file) the same way §4/§10/§11 are already checked for mechanic variety** — these lessons
   are load-bearing build rules, not historical trivia.

This section will grow over time as more feedback comes in. Treat every new entry with the same
weight as the rest of this document — these are things a real student or teacher noticed broke or
felt wrong, which is exactly the kind of signal this project exists to act on.

### 12.1 Lessons from `sim-mirror-word-mystery` feedback (2026-09-23)

A student's feedback on this 3D mirror-writing activity surfaced two reusable bug classes and one
reusable enhancement idea, now standing rules for every simulation:

- **Stale DOM-node event bindings when a stage rebuilds via `innerHTML`.** Any simulation that
  mounts a persistent 3D canvas (Three.js or otherwise) into a container that gets destroyed and
  recreated on re-render (e.g. `host.innerHTML = ...` between rounds/questions) must never bind
  drag/pointer listeners to that wrapping container directly at first-mount only — the container is
  a *new* DOM node on every rebuild, so listeners silently stop firing after the first round while
  the underlying canvas/state (if held in a persistent singleton) looks fine. The bug is invisible
  in code review and only shows up as "the first rotation was amazing, then it stopped working,"
  which reads as a working feature that broke, not an obviously missing one. **Fix pattern:** hold
  orbit/drag state on a persistent object (not a closure over the container div), and rebind
  listeners to the *current* live container on every mount/round, not just at initial init. When
  building or reviewing any orbit-on-drag 3D scene, explicitly test dragging on round 2+, not just
  round 1 — a scripted or manual test that only ever exercises the first round will pass while this
  exact bug ships.
- **Fixed-size containers must size to their actual content, not an assumed worst case.** Any
  container built to display variable-length text/words (a "mirror," sign, card, label, speech
  bubble) must compute its size from the specific content it will show — the longest word/string
  actually used in that activity's `config.json` — rather than a single hardcoded size picked while
  testing with one example word. Before flipping any such activity to `"live"`, check every word/
  string routed through that container, not just the one used while building it.
- **Colour-coding by progress/question is a valid, well-received enhancement pattern.** Cycling a
  distinguishing colour (a palette keyed by round/question index) across an otherwise-identical 3D
  object between questions is a cheap way to reinforce "you're on a new question now" and was
  called out as a specific positive ask. Consider this as an available technique — not mandatory
  everywhere — wherever a simulation reuses one 3D object across multiple rounds/questions and
  could use a lightweight visual cue that the round has changed, beyond just the text/HUD updating.

### 12.2 Lessons from general site feedback on gamification and content depth (2026-09-23)

Diego, reviewing the site broadly rather than one activity: "not enough is gamified... you're
repeating the video game style too often, using that rotating thing... make it more gamy, like a
3D sort of video game instead of that style... please ensure there is much more to practice
there... very, very quick to go through it." Applied immediately to `sim-fraction-bakery`
(v1.4 — a customer-order queue added to both the ratio mixer and the fair-share kitchen, a brand
new third hands-on Investigate moment (the Fraction Model Workshop, tap-to-shade bar model), and
the bonus round switched from the arcade tunnel-rush genre to the realistic-3D quest genre with
real bar-model icons on every collectible instead of bare text). Two reusable lessons follow:

- **A repeated visual "signature" across many simulations reads as laziness even when each
  instance is individually well-built.** If several recent simulations in a row lean on the same
  visual treatment — the arcade tunnel-rush's flying-item-toward-a-ring shot, or a plain rotating
  orbit-camera 3D scene with nothing distinctive inside it — a student/parent moving between them
  notices the repetition before they notice the content. **Before building a new simulation's
  bonus round or hero 3D scene, check not just the current course (the existing `mechanic`/genre
  lookup discipline in §4/§11) but the last 2-3 simulations built site-wide, regardless of course,
  and deliberately pick a different visual treatment if they were samey.** This is stricter than
  the existing "alternate arcade vs. quest per course" rule — it is a site-wide variety check, not
  just a per-course one, precisely because a student/parent experiences the site as one continuous
  thing, not siloed by course.
- **"An item flies at you" is not visually complete without something to actually look at.**
  Diego's specific complaint about the arcade round — "it doesn't have anything in the image" —
  was about `engine/arcade.js`/`engine/quest3d.js` items passed with only a bare text `label` and
  no `img`. **Every arcade/quest item should carry a real `img`** — a photo where the activity has
  one (already required elsewhere), or, for abstract content with no photographable subject (a
  fraction, a ratio, an equation), a small generated icon that actually depicts the content (e.g.
  `barIconDataURI()` in `sim-fraction-bakery`'s `activity.html` — an inline SVG data URI of a
  shaded bar model) rather than plain text standing in for the visual. A bare-text item is now a
  policy miss for any new arcade/quest integration, the same standing as a missing `learningFocus`.
- **"Enough to practice" means multiple genuinely different attempts per mechanic, not one
  control manipulated once.** A single slider-then-button interaction that logs one trial and
  moves on reads as "quick" regardless of how well-designed that one interaction is — this is the
  same underlying problem the 2026-09-18 "three hands-on moments" amendment (§4) was written to
  fix, and `sim-fraction-bakery` had in fact only shipped two hands-on moments at first review, not
  three — a real compliance gap this feedback caught. **When building or reviewing any Investigate
  mechanic built around setting-then-confirming a value (a slider + a "do it" button, a picker + a
  submit), default to a queue of several distinct target values the student works through in
  sequence** (see `RATIO_ORDERS`/`SHARE_ORDERS`/`MODEL_TARGETS` in `sim-fraction-bakery`'s
  `activity.html` — each panel now presents an explicit "order"/"target" banner and a progress
  count, and a visible celebratory reaction — see [[discovery-lab-production-bar]] — plays when the
  student's setting matches it), not a single one-shot control. This directly satisfies both "more
  to practice" and the requirement that Investigate feel like managing several distinct dynamic
  things rather than one static form.

### 12.3 Lesson from `sim-fraction-bakery` feedback — real objects, not blocks/letters/numbers (2026-09-23)

Diego, looking at the Icing Ratio Mixer's flat red/white rectangle strip: "can you make it more visual?
so the student can see a chocolate bar, or whatever whilst doing the practice, not just numbers and
letters? Apply this always... this is a critical rule, clear?" The specific fix (cupcakes with piped
icing swirls for the ratio mixer, a real snappable chocolate bar for the fair-share kitchen and the
orient diagram) is recorded as the reference pattern in the new CRITICAL amendment at the end of §4 —
search "must depict a real, recognisable object." The generalisable lesson, for every future
simulation in every subject:

- **A countable manipulative (ratio parts, shared amounts, tally counts, anything the student is
  literally counting units of) must be drawn as the real thing it represents**, not a coloured block
  standing in for it and not a bare number/letter. Plan this at design time, the same way the
  three-hands-on-moments and `learningFocus` are planned up front — never ship the abstract-block
  version and wait for this feedback to be repeated activity by activity.
- **This was also a caught compliance gap, not just a style note**: the abstract-rectangle version had
  already shipped and been reviewed once before this feedback arrived, which is exactly the kind of
  thing this checklist exists to prevent recurring. When reviewing any Investigate mechanic before
  flipping `status` to `"live"`, explicitly check every rendered manipulative against this rule, not
  just the mechanics singled out in past feedback.

### 12.4 Lesson from `sim-spaceship-earth` feedback — line-art SVG icons for real objects are not
"realistic" enough; use real photos, not just any SVG (agreed 2026-09-24, standing rule).

Diego, looking at the cargo-sort station's icons (a solar panel, a coal plant, a factory, a plastic
bottle, drawn as small flat line-art SVGs): "those emojis are not very clear, what do they mean?
Please replace them with real images for a more realistic experience... from now on make this a rule."
He is right that they were unclear — several of the hand-drawn icons (the factory read as a bar chart,
the coal plant and bottle were ambiguous shapes) failed even at the basic job §4's visual-manipulatives
rule already requires: a student should be able to tell what something is from the picture alone.

- **This sharpens, not replaces, the existing "real photo over SVG illustration" rule (§4, amendments
  2026-09-07/08 and the visual-manipulatives CRITICAL rule).** Those rules already say a photographable
  real object gets a real photo, not a drawing — this activity's own cargo items (solar panel, coal
  power plant, coral reef, factory, bicycle, plastic bottle, rainforest, wind turbine) are *all*
  textbook cases of exactly that: real, common, easily-photographed things. Building them as
  hand-drawn line-art SVGs instead was a direct miss of an already-standing rule, not a new gap — same
  status as [[discovery-lab-visual-manipulatives]].
- **Any small icon/token representing a real-world object in a sort/match/cargo/inventory-style
  mechanic must be sourced as a real photo** (Wikimedia Commons, CC0/CC-BY/CC-BY-SA, license verified
  on the file's own page, vendored into the activity's own `photos/` folder, credited per the existing
  photo rule) **unless the object is genuinely abstract or not a single photographable thing** (a
  concept, a process, a cross-section, a fraction/ratio unit — where a drawn SVG remains correct, per
  §4). A same-size square/rounded-square thumbnail crop of the real photo is the right shape for a
  cargo/sort tile — this is a styling detail, not a reason to fall back to a drawing.
- **Before building any new sort/match/inventory mechanic, ask per item: "is this a real object a
  camera could photograph?"** If yes, that item needs a real photo, full stop — this is now checked at
  the same design-time step as `learningFocus` and the mechanic choice, not discovered from feedback
  after the sim ships. If sourcing 6-10 real photos for a mechanic feels heavy, that is normal for this
  kind of activity and not a reason to substitute drawings.

### 12.5 Lesson from `sim-spaceship-earth` feedback — bonus-round items rendering as blank/black
tiles; the two shared genre modules are being defaulted to far too often (agreed 2026-09-24, standing
rule, corrects real drift from an existing rule).

Diego flagged two things from one screenshot of the "Planet Patrol" bonus round: (1) the collectible
items were rendering as flat, unlabelled dark rectangles floating above blobs — no picture on them at
all — and (2) "this is not the first simulation with this issue... vary the amount of videogames, as
you seem to be using this one too often... you are doing this very often." Both are real and distinct:

- **Root cause of the blank tiles**: `engine/quest3d.js` (and `engine/arcade.js`) only draws a real
  texture on an item when that item's data object carries an `img` (a URL/data-URI) —
  `if (it.img) { const tex = loader.load(it.img); ... }` in `quest3d.js`. An item built with only a
  `label` and no `img` silently falls back to a flat colour plane, which is exactly the "empty black
  square" Diego saw. **Before shipping any activity that mounts `mountArcadeRush`/`mountQuest3D`,
  actually look at a screenshot of the bonus round in progress, not just the code** — a missing `img`
  field is invisible in a code review but immediately obvious on screen. This is now a required part
  of the pre-publish QA pass (Section 5's checklist), same standing as generating and reading the
  evidence PDF: mount the bonus round, screenshot it mid-play, and confirm every collectible/flying
  item shows a real picture, not a bare colour or bare text.
- **The deeper, repeated problem: defaulting to `engine/arcade.js`/`engine/quest3d.js` because they
  already exist, instead of building the bespoke mechanic the 2026-09-23 "Bonus Game Mechanic Library"
  amendment (§4) actually requires.** An audit at this date found *every* shipped bonus round site-wide
  is either `mountArcadeRush` (tunnel-rush) or `mountQuest3D` (rover-collect) — none of the other 8+
  named mechanics in that library (launch-and-land, build-and-balance, sorting conveyor, timing/rhythm
  catch, hidden-object scene hunt, race/vehicle control, tycoon/resource loop, precision instrument
  challenge) have ever actually been built, despite being written into CLAUDE.md as the standing menu.
  `sim-spaceship-earth` reached for `mountQuest3D`'s drive-and-collect shape a third time (after
  `sim-fraction-multiplication-lab` and `sim-vertebrate-sorting-lab`), which is also the same specific
  interaction as `sim-vertebrate-sorting-lab`, not just the same genre — a direct repeat of the exact
  failure the "vary the specific mechanic inside a genre too" amendment (§4, 2026-09-18) already
  named. Reaching for an already-built shared module is the easy path for whoever is building the
  activity; that convenience is exactly what keeps producing this feedback, and it stops being
  acceptable as an excuse now that Diego has named it twice.
- **Standing rule, going forward: before wiring up a bonus round, list what the last 4-5 simulations
  built sitewide actually used (both the shared-module genre AND, if it's quest3d, the specific
  interaction), and if the answer skews toward `mountArcadeRush`/`mountQuest3D`, build a genuinely new
  mechanic from the library instead of reusing one of the two existing shared files** — even though
  that is more work than importing an existing module. A new bespoke mechanic does not need to become
  a third shared `engine/` file immediately; a good one-off implementation local to that activity is
  fine, and only gets promoted to a shared module once a pattern is proven, the same way `arcade.js`
  and `quest3d.js` themselves started as one activity's bespoke build before being generalised.
  `sim-spaceship-earth`'s own cargo/sort theme is actually a strong natural fit for the **sorting
  conveyor** mechanic named in the library (items moving past on a belt that the student diverts into
  the right bin in real time) — prefer building that (or another still-unused library mechanic) over
  `mountQuest3D` the next time this activity's bonus round is touched.
- **This does not relax anything about the bonus round itself** (still optional/skippable, ~2 minutes
  of real play, mute button, keyboard-operable, reduced-motion safe) — it only changes which mechanic
  gets picked and requires actually looking at it on screen before calling it done.

### 12.6 Reinforcement — the missing-`img` blank-tile bug recurred on `sim-plant-biology`; the fix is
always a real photo, never an emoji (agreed 2026-09-25, non-negotiable, supersedes any doubt left by
§12.5's wording).

`sim-plant-biology`'s "Plant Power Rush" bonus round shipped with every `ARCADE_CLUES` item carrying
only a `label` and `laneId`, no `img` — the exact §12.5 root cause, on a simulation built before that
amendment existed but never retrofitted before going live, and never caught by the pre-publish QA
pass §12.5 itself added. Diego: "I am sick of this, this is a recurring issue... don't fix it by
adding an emoji, but by adding images." Fixed on this activity by giving every clue a real photo —
`photos/arcade-roots.jpg`/`arcade-stem.jpg`/`arcade-leaf.jpg` (tight crops of the activity's own real
navy-bean seedling photo, sized/verified individually, same debug-overlay discipline as hotspot
placement) and `photos/arcade-flower.jpg` (a separate real photo, a hibiscus close-up chosen because
it shows stamens/pistil unusually clearly, CC BY-SA 3.0, credited under the launch card). This is now
recorded as the reference fix for this exact bug going forward:

- **The only acceptable fix for a blank/fallback-colour bonus-round tile is a real photo `img`, never
  an emoji glyph and never a drawn/generic icon standing in as a shortcut.** This is not a new rule —
  it is §4's existing real-photo-over-illustration rule and the visual-manipulatives CRITICAL rule
  ([[discovery-lab-visual-manipulatives]]) applied to arcade/quest items specifically, spelled out here
  because §12.5 documented the *bug* clearly but did not say this explicitly enough to stop the same
  gap from shipping again immediately afterward. An emoji is banned as a *fix* for this bug even though
  §4's 2026-09-21 amendment relaxed emoji as a general design choice elsewhere — a floating item in a
  3D bonus round representing a real, photographable subject (a plant part, an animal, an object) always
  gets a real photo here, full stop.
- **Where a single item has no obvious one-to-one real photo** (an abstract clue describing a function
  rather than a single object, or several clues about the same category), reuse a real photo already
  vendored for that activity — crop a fresh region of an existing photo if needed (see the roots/stem/
  leaf crops above, each independently sized and checked, not one crop reused blindly for three
  different clues) — rather than falling back to no image or a generic icon.
- **§12.5's pre-publish QA step ("mount the bonus round, screenshot it mid-play, confirm every item
  shows a real picture") applies retroactively to every simulation that predates §12.5, not only new
  ones** — `sim-plant-biology` predated that amendment by six days and still shipped the bug, which is
  exactly the gap this line closes. When next touching ANY existing simulation with an arcade/quest
  bonus round for any other reason, check its items for a missing `img` as part of that visit, the same
  "fix it when you're back in there" discipline already used for other retroactive amendments in this
  file (visual manipulatives, marker-only data split).
- **This item stays open as a known site-wide risk until it has been audited.** No full-library sweep
  of every existing arcade/quest item for a missing `img` has been done as of this date — do not assume
  `sim-plant-biology` was the only offender; treat any other simulation's bonus round as unverified
  until someone has actually looked at a screenshot of it mid-play.

### 12.7 Lesson from `sim-space-rock-patrol` feedback — flat coloured primitives and near-empty dark
boxes read as "basic," even when the mechanic and content are correct (2026-09-28, standing rule).

Diego, looking at the Steer the Comet 3D scene (a flat-shaded Sun, a solid-colour comet, a plain
translucent cone for the tail, an otherwise empty black background) and the Meteor Shower Watch bonus
round (a mostly-empty dark box with a handful of tiny static dots and one thin line appearing every few
seconds): "this simulation is too basic... this is not the type of videogame I want to see in
simulations, it needs to be way more exciting." Both scenes were functionally correct — the mechanic,
the science, the pacing all worked — but read as low-effort because nothing in them had real depth,
texture, or continuous motion. This is a distinct, generalisable failure mode from anything named
before it (§4's mechanic-variety and real-photo rules are about *what* the interaction is; this is
about *how visually rich the execution is*, even for an already-correctly-chosen mechanic):

- **A Three.js scene with only flat `MeshBasicMaterial`/`MeshStandardMaterial` solid colours and an
  empty black background is not finished, regardless of how correct its physics/logic is.** Before
  calling any 3D scene done, it needs at minimum: a real starfield or equivalent ambient dressing (not
  literal blackness), at least one surface with generated texture/noise rather than a flat colour (the
  Sun, a planet, a rock — anything large enough on screen to read as "flat" otherwise), and continuous
  idle motion beyond just camera auto-orbit (self-rotation, drift, tumbling debris). `sim-space-rock-
  patrol`'s fix — `makeStarField()`, `makeNoiseTexture()`, `makeGlowTexture()` helpers added to that
  activity's own `<script>` — is the reference pattern; these are cheap (small canvas-generated
  textures, no network fetch, no CDN) and worth reaching for by default on every future 3D scene, not
  just as a fix when flagged.
- **A particle effect (a tail, a trail, a burst) drawn as a single flat-shaded mesh (a cone, a plane) is
  a placeholder, not a finished effect.** A real particle system (`THREE.Points`, vertex-coloured,
  continuously redistributed/animated per frame) reads as genuinely dynamic in a way a static flat mesh
  never will, for roughly the same code cost. Reach for `THREE.Points` by default for anything meant to
  look like a flowing/trailing/bursting phenomenon (a comet tail, smoke, sparks, a magic effect) rather
  than a solid mesh standing in for it.
- **A 2D/DOM/CSS "arcade sky" mechanic needs constant visible motion, not just the scored target
  appearing every few seconds.** A dark box that sits empty 80%+ of the time between spawns reads as
  broken or unfinished even when the underlying timing logic is working exactly as designed. Add
  cheap, purely decorative, non-scored motion (background streaks, twinkling stars with staggered
  animation-delay, a drifting/static moon or planet silhouette, soft colour-wash gradients) so the
  scene is visibly alive at every moment, not just during the few seconds a real catchable target is
  on screen. None of this needs to affect scoring or timing — it is pure "juice," and it is exactly
  the kind of low-cost addition that makes the difference between "basic" and "exciting."
- **Every hit/miss needs its own dedicated, satisfying reaction beyond the existing particle burst** —
  a floating score popup (e.g. "+10" that rises and fades), a brief full-panel colour flash tied to
  hit vs. miss, not just a shake on the button being pressed. Reuse this pattern (`popup()`/
  `flashSky()` in `sim-space-rock-patrol`'s bonus round) for any future timing/catch mechanic.
- **A real contrast bug was caught and fixed in the same pass, worth naming since it is an easy trap
  when building a dark space-themed HUD**: text colours chosen for legibility against a dark game
  panel (pale blue, white) are invisible if that HUD sits outside the dark panel, on the surrounding
  card's normal light background. Any HUD/score display for a dark-themed game panel must live inside
  (or have its own matching dark background fused to) that dark panel — never assume the ambient page
  background will be dark just because the game scene is.
- **This is a floor for every future dynamic scene or bonus round, in every subject** — not a one-off
  fix to this simulation's comet station or meteor shower. When building or reviewing any new 3D scene
  or 2D/DOM arcade-style mechanic, explicitly check it against this list — real texture/particles/
  starfield dressing, continuous background motion, a dedicated juicy reaction per hit/miss, and HUD
  contrast against its actual background — before considering it finished, the same standing as the
  three-hands-on-moments and visual-manipulatives checks already required in §4.

### 12.8 Lesson from `sim-seed-germination-lab` feedback — the bonus round shipped as a blank tile AGAIN (2026-09-30)

Diego: "The videogame doesn't work, no images... This type of videogame never seems to work, it is
embarrassing." The Seed Species Rush passed only text `label`s to `mountArcadeRush` (the §12.5/§12.6 bug a
third time) and was the shared tunnel-rush again. Rebuilt as "Sowing Sorter", a **sorting-conveyor**
round (`conveyor.js` in the activity folder, the first non-arcade/non-quest bonus mechanic in the library):
real licence-checked photos ride a belt and are sorted into bins. Standing rules:

- **Before wiring any bonus round, open it and look at a mid-play screenshot; a text-only card is a
  defect.** Every card/item must be a real photo (vendored in `photos/`, credited via `photos/credits.json`).
- **Do not reach for `arcade.js`/`quest3d.js` by default** — build from the mechanic library (§4). A local
  `conveyor.js`-style module per activity is fine until a mechanic is proven enough to promote to `engine/`.
- **Pattern to reuse:** wall-clock `setInterval` clock (rAF draws only), 1-3 keys + real `<button>` bins,
  in-place feedback naming the right answer plus a one-line memory hook, no fail state, mute button,
  end screen listing the cards to revisit.

### 12.9 Lesson from `sim-mission-blue-planet` feedback — a slider-plus-drop-button Experiment reads as "very basic" (2026-10-01)

Diego: the Salinity & Buoyancy Station (one salinity dial, one egg, a hydrometer needle) "is very basic... I
have generated another one which is much more in line with the way I want you to design simulations," and
handed over the controls panel of a richer design (a React/Tailwind component, controls only — no scene or
physics code). Rebuilt as the "Brine Lab" (activity v1.4). Reusable lessons:

- **A partial component from another tool (React/Tailwind, controls only) is a design brief, not a file to
  upload.** The §10 "upload Gemini's complete HTML verbatim" exception covers only a finished, self-contained
  page. Anything that needs a build step or CDN (React, lucide-react, Tailwind) must be ported to plain JS/CSS
  in the activity, keeping every control and feature the source shows — and the missing parts (3D scene, physics)
  designed to the same level. Say so once; don't silently drop features.
- **Prefer a live physical model over a scripted animation for the Experiment's core object.** Brine Lab's
  specimen runs a real little buoyancy simulation (gravity vs. displaced-fluid force, drag), so it sinks, floats,
  bobs or hangs suspended for the right reasons and keeps reacting if salinity/temperature change while it is in
  the water. Show the forces (weight vs. buoyant force, optional 3D arrows) as live telemetry, not only the verdict.
- **Let the student vary more than one thing, but keep the assessed fair-test path intact.** Extra variables
  (temperature, six specimens) were added as extensions; the lede tells students to keep the egg at 15 °C for the
  main trials so the existing Explain/Apply questions and `marking.json` still describe exactly what was tested.
  New variables go into the Investigation Record as their own columns (temperature, specimen).
- **Canvas-generated Three.js textures need `encoding = THREE.sRGBEncoding`** when the renderer outputs sRGB,
  or they render washed-out/too bright. Also: the preview browser only advances `requestAnimationFrame` when a
  screenshot is taken — to test physics, patch `requestAnimationFrame`/`performance.now` and step them manually.
- Open item: the specimen picker uses small drawn SVG icons (the 3D scene shows the objects); swapping in real
  licence-checked photos per §4/§12.4 is still to do if Diego wants it.

### 12.10 Lesson from `sim-ocean-power-grid` v2.0 — porting an external simulator into the Experiment (2026-10-01)

Diego supplied a React/TypeScript marine-energy simulator ("OceanCurrents", AI Studio export) and asked for it to
**replace the central Experiment as-is**, with every section (Orient → Evidence) adapted to its metrics. This
replaced v1.0's Energy Bench + Harbour Isle Grid city game (that game and its bonus-round slot are intentionally
gone — the supplied simulator *is* the game; do not restore them). Standing rules for any future external-app port:

- **Port, don't embed.** A framework/build-step app is a design brief, not a file to upload (§10's "verbatim" exception
  covers only finished single HTML files). Re-implement in plain ES modules + vendored Three.js (here: `marine-data.js`,
  `marine-engine.js`, `marine-scene.js`, `marine-ui.js`, `marine-sim.js`, `marine-sound.js`). Keep the source's numbers,
  formulas, technologies and metrics exactly; replace lucide/Tailwind/confetti with local DOM/CSS/canvas.
- **Bot-test the source's win conditions before shipping them.** Run bots in the browser (no Node here) against every
  mission. This port found Mission 1 unwinnable on its stated budget, Mission 3's land target unreachable (a unit-scale
  bug), solar that never slept at night, and a Cloudy preset that zeroed solar only in the display. Fix the minimum
  number (funds, a scale factor) and document it in the engine header and to Diego — don't silently rewrite the physics.
- **An external sim still must produce marker-grade evidence.** Add an in-sim "Log snapshot" (and a save-mission-result
  button) that writes real rows via `api.recordTrial`; design Record columns for the sim's own variables, and keep column
  labels to short words (the PDF table divides width equally across columns, so words over ~7 characters break).
- **Game state on `setInterval`, never rAF** (30-minute tick loop and the service boat both do this); give the scene a
  keyboard route (position slider + Place button, arrow/+/- camera keys) and a 2D fallback if WebGL is missing.
- **Module URLs must be byte-identical** everywhere (`marine-data.js?v=2` in every importer) or the browser loads two
  separate copies and state diverges.

### 12.11 Lesson from `sim-ocean-power-grid` v3.0 - a "version 3" of an ported external app can change the experiment design (2026-10-03)

Diego sent a third OceanCurrents zip. Unlike the second (help layer only) it removed the Test Weather buttons in favour of a natural 10-day weather cycle, added real photos per technology, 2-D placement (x and z) and a built-generator card. Standing rules:

- **Diff every new zip against the previous one before assuming it is cosmetic** (`diff -rq`, then the engine/data/types diffs). A changed *experiment control* (here: Test Weather -> natural weather) means the Hypothesis, Explain wording, marking.json examples, Record column labels, tutorial/guide copy and every "Test Weather" mention must change in the same pass; grep for the old control's name.
- **Re-run the mission bot after any weather/physics change.** The harsher natural cycle made Mission 1/2 unwinnable at the old funds; they were re-tuned (700k/750k, Mission 2 starts on Day 4) and the in-sim hint now points to 24/7 baseload.
- **Images supplied inside a zip are not licence-checked photos.** The two used (OWC, tidal kite) are visibly AI-generated, so they are labelled "illustration" in the dialog and the credits list, not presented as real photos; the other supplied images duplicated or mismatched technologies and were not used.

### 12.12 Lesson from `sim-ocean-power-grid` v3.3 - a fifth OceanCurrents zip, and "same display as AI Studio" (2026-10-05)

- **Layout is part of the port, not just logic.** Diego compared the Discovery Lab page with the AI Studio original and the tall, scrolling layout lost. Standing rules for any ported external app: match the original's screen economy (compact header with every tool, floating primary action over the scene, live readings in a single strip, a 3-column dashboard), give it a real full-screen button, and keep the original's **Hide top menu / Hide bottom menus** buttons with floating "Show ..." pills so the 3D scene can be enlarged. Both the full lab and the Free Play page share the same `marine-*` modules, so a change lands in both.
- **Two pages, one set of modules.** `sim-ocean-power-grid-free-play` imports `../sim-ocean-power-grid/marine-sim.js`; bump the `?v=` on every `marine-*` import (all modules plus both `activity.html` files) together, or two module copies load.
- v3.3 added the air-drop helicopter ($8,000, flies from a city heliport tower, winches a floaty, restores integrity to 100%), looping boat/helicopter engine sounds that obey the mute switch, one-at-a-time mentor alerts with 5 s auto-dismiss, and exactly three celebration bursts per new generator. Beacons stay steady (no flashing, CLAUDE.md §6).

### 12.13 Lesson from `sim-lung-command-oxygen-exchange` feedback — the right answer was always the top option (2026-10-20)

Students learned that the correct choice is always first, because config options were authored with the answer at `a`. Fixed in the engine: `makeMC` (`engine/engine.js`, engine v20) shuffles option order with a seeded shuffle (question id + page path), so it is stable per question across reloads/languages but differs between questions and activities. Standing rules:

- **Never rely on authoring order for multiple-choice position.** The engine shuffles every `mc`/`multi` (including Question and Hypothesis stages); set `"keepOrder": true` on a question only when order carries meaning (ordered scales, "both of the above").
- **Any hand-built quiz inside an activity or bonus round (e.g. `BC_QUESTIONS`) must shuffle its own options** and compare by original index/id, not displayed position.
- Spot-check a new activity by listing answer positions across its questions; they should not all land in the same slot.

### 12.14 Lesson from `sim-grid-commander` (Renewable Energy M1 Sim 3, 2026-10-28) - gamifying a supplied digital-twin sim
Diego sent a React/Tailwind "Thermodynamics & Energy Grid Digital Twin" zip and asked for better graphics, more gamification and the same tools. Ported to plain ES modules (`grid-engine.js` physics + missions, `grid-scene.js` Three.js diorama, `grid-ui.js` HUD, `freq-game.js` bonus). Standing rules:
- **Bot-test every economy/mission before shipping, and read the per-hour numbers, not just the stars.** Bots found: a power shortage that *earned* money (the spike price multiplied revenue), hydro pumping 20 MW more than the surplus so the battery drained while pumping, initial wind farms at the wrong capacity, a price shock too weak to matter, and a 150 MWh target unreachable without building. Fixes: revenue at base price plus a lost-load penalty, heat-rate fuel cost, per-mission targets calibrated so idle = 0 stars and a good plan = 3 stars.
- **Run the sim clock in sim-minutes as a float.** The source floored the minute each tick so the clock stalled at 1x; wear, water and money must also scale with sim-hours.
- **Snap every facility's y to `terrainHeight()`** (the source positions were buried in the hills) and keep a placement validity check with a visible reason (`spotCheck`) plus an auto-place button as the no-mouse route.
- **Mobile 3D needs a camera fit** (`fit = 1/aspect` multiplier) and a far plane larger than the sky dome, or the sky clips black; hide marker names on narrow screens.
- **A bonus round can be a precision-instrument challenge:** `freq-game.js` ("Frequency Control Room", 120 s wall-clock `setInterval`, no fail state, silent so no mute needed, memory hook per event, real photos on the three sources).

### 12.15 Lesson from student feedback - Record and Explain must not force back-and-forth (2026-11-04, standing rule)

Feedback: the Record stage (Investigation Record) and the Explain stage are separate pages, so a student writing an Explain answer has to flip back to see their own data. Standing rules for every new simulation (and any existing one when next opened):

- **The student's recorded data must be visible while they write Explain (and Apply).** Do not make them navigate back to Record. Acceptable patterns: (a) a compact, collapsible "Your records" panel (sticky or side-by-side on wide screens, above the question on phones) repeated on Explain/Apply; (b) a "pick your evidence" step where the student taps the 2-3 most relevant trials and those are pinned beside/above the answer box (also strengthens the "quotes at least two of your own trials" marking points); (c) merging Record and Explain into one page, table on top, question below.
- Prefer (b) layered on (a): it keeps the page clean and makes selecting relevant evidence part of the thinking. Whatever is used must be read-only, keyboard-operable, Spanish-ready and phone/tablet-safe, and must not change the 10-stage names or marking.
- **Selected-records carry-over:** where an activity's Record stage asks the student to pick/select a few records (key trials, best evidence), Explain and Apply show ONLY those selected records (with a small "show all records" toggle for reference). Activities with no selection step show the full compact records panel. The Record page itself stays unchanged.
- **BUILT 2026-11-04 (engine v21):** `evidencePanel()` in `engine/engine.js` shows the records on Explain and Apply for every activity with `record.columns`. Students tap "Use" on trials; picks persist in `state.pinned` and later visits show only those, with a "Show all" toggle. Record page unchanged. Strings `evpanel.*` in `i18n.js` (en/es).
- Implement once in `engine/engine.js` (shared evidence panel fed from the existing trial log), never per activity.
- **"My records" side panel (engine v27, 2026-11-27):** a floating "My records (n)" button on EVERY stage except Record/Evidence opens a docked/overlay side panel with the same live, pinnable table, so students never leave the stage they are on to look something up (Esc or Close shuts it; on screens 1100px+ it docks and the page makes room). From engine v28 the same panel also holds the success criteria ("What I am aiming for") and, on Apply, the student's own Explain answer; the button reads "My goals" until there are records. Same extension idea applies to any future cross-stage reference (e.g. keeping the Explain question or success criteria visible): build it once in `engine/engine.js`.
- **Bug fixed 2026-11-27 (engine v26):** the panel was built once at page load and silently skipped when the trial log was empty, so a student who did the whole activity in one sitting never saw it on Explain/Apply (only after a reload). `fillEvidencePanel()` now redraws every panel from `refreshRecord()` whenever trials change. Lesson: any stage that mirrors live data must redraw on change, never be built once at load; test it by doing the activity then opening the stage, not by reloading.

### 12.16 Lesson from `sim-orchard-market-fraction-review` feedback - in-stage progress was lost on reopen (2026-11-04, standing rule)

A student closed the tab and reopened it (Chrome): the engine restored the stage and logged trials, but the station round counters were plain `let round = 0` variables, so every station restarted at order 1. Rules for every simulation:

- **Any progress inside Investigate (round/order index, score, streak, current tab/station, placed items, game phase) must live in `sim.state` and be followed by `sim.saveState()`**, never only in a local variable. Test by reloading mid-Investigate and confirming it resumes where it left off.
- Do not bump `config.version` just to ship a fix like this: saved work is keyed by version and a bump wipes every student's progress.
- The engine method is `sim.saveState()`; `sim.save()` does not exist (calls like `sim.save && sim.save()` were silent no-ops in several sims). Do not use it.
- Audit done 2026-11-04: about 28 simulations now persist their round/station/score progress. Not covered: bonus games (timed, unmarked), half-finished inputs, the embedded-iframe sims (marisma-wetland, day-zero-reservoir, cuvier-deep-dive) and the live-session Primary Enrichment pages, which need their own change.

---

## 17. Revision websites (`exam-N-revision/`) — standing rules (agreed 2026-10-27)

Diego now gives the source material (a PDF of slides, a Word revision booklet, and the exam questions as a *reference for what is asked*) and Claude designs the revision site itself (see [[discovery-lab-no-claude-design-for-now]]). Reference builds: `secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/exam-1-revision/`, `exam-2-revision/`, `exam-3-revision/`.

- **Never show the exam's own answers or reuse its questions.** The exam questions only tell you what must be covered so a student who revises well could score 100%. Write an original practice bank (about 100+ questions, 20 drawn at random per attempt, answers reshuffled) plus original long-answer builders.
- **Every revision site has: lessons with interactive activities, 3D animation, live labs, real licence-checked photos with credits and a tap-the-part photo activity, a bonus game (never the same mechanic as the previous site), a practice exam, badges, and a downloadable PDF booklet.**
- **3D is mandatory** on every revision site and every simulation from now on (vendored `engine/vendor/three.min.js`, orbitable or continuously animated, with a calm non-WebGL fallback and reduced-motion respect). Exam 1: 3D cell. Exam 2: 3D energy island. Exam 3: 3D fertilisation / pregnancy / pH scenes.
- **Spanish is mandatory** on every revision site and every simulation (CLAUDE.md §15). Revision sites use `engine/revision-kit.js`: all English strings go through the shared `T()`/`translateDom()` and a per-site `es.js` dictionary keyed by the exact English string. Unknown strings are logged to `window.__dlMissing`; a site is not done until that list is empty in Spanish mode. The PDF booklet is generated in both languages and the download button picks the current language.
- **Phone and tablet layouts are essential.** Test every revision page at 375x812 (phone) and 768x1024 (tablet) before publishing: no horizontal page scroll, 44px touch targets, canvases and 3D stages scale, the sticky nav scrolls sideways, tables scroll inside their wrapper, labs stack to one column.
- **The PDF booklet is a designed Discovery Lab document, not the Word file.** Build it with `tools/make-booklets.py` (HTML + CSS printed by headless Edge): gradient cover, coloured lesson pages, key-idea boxes, diagrams, check-yourself questions, revision tasks, checklist and a short answer key. Never ship the raw teacher Word export.
- **Photos:** real, licence-checked Wikimedia Commons photos, vendored into the site's own `photos/`, credits in `photos/credits.json` and shown on the page; verify tap-targets on photos with an overlay.
- **Timers/game state use `setInterval` wall-clock time, never `requestAnimationFrame`.** Bonus games have no fail state and their own mute button.

---

## 18. Hyper-real 3D simulations - standing rule (agreed 2026-10-26)

Diego: from now on simulations are built **hyper-real and in 3D, so they feel more gamey.** This applies to every new simulation and to any existing one next time it is opened.

- The core Investigate scene (not only the bonus round) is a realistic, orbitable or actively playable 3D scene using vendored Three.js: physically based materials, ACES tone mapping, soft shadow maps, fog, real textures or licence-checked photos, particle effects, and continuous idle motion.
- Physics and manipulation should be believable (things fall, float, flow, collide for the right reasons) and the student operates them directly, game-style.
- Everything else stays mandatory: the non-WebGL fallback, reduced-motion respect, keyboard route, always-visible mute button, no fail state, the 4-moments floor (section 4), and Spanish (section 15).
- Plan the 3D scene at design time with `learningFocus` and the mechanic choice, and record it in the commit message.

### 17.1 Exam 4 revision site (2026-10-27) - what is new
`exam-4-revision/` (Lessons 17-20) is the first revision site built to section 18's hyper-real rule: `make3D(..., {real:true})` in `engine/revision-kit.js` turns on ACES tone mapping, soft shadows and a procedural studio environment; `scene.js` holds the shared glass beaker / bulb / cell / bubbles builders; `labs.js` the Neutralisation Lab (titration-style pH model), Circuit Workshop (real series/parallel physics, tap a bulb to blow it) and Current Lab; `bonus.js` is "Reaction Range", a launch-and-land shooting gallery (answer = the board the flask lands on). Next revision site must pick a different bonus mechanic. Note `initLang` imports `revision-es.js?v=N`: bump N whenever the dictionary is rebuilt or browsers serve a stale Spanish dictionary.

### 17.2 Exam 5 revision site (2026-10-27)
`exam-5-revision/` (Lessons 23-28) reuses the section 18 pattern: shared `make3D(..., {real:true})`, a 3D breathing torso (`buildTorso` in `labs.js`), a 3D muscle lab (tendons, bellies that thicken when contracting), a particle box with a piston, and the "Bone Builder" bonus (build-and-assemble: answer a question, the real 3D body part flies into its slot). Bonus mechanics used so far per revision site: Exam 1 sorting conveyor, Exam 2 tycoon, Exam 3 steer-through-the-answer runner, Exam 4 launch-and-land gallery, Exam 5 build-and-assemble: pick a different one next. Gotcha: never write to `textContent`/`innerHTML` every frame in a lab loop (use a change check); in Spanish mode `observeDom()` re-translates on every mutation and a per-frame write makes the page crawl.

### 17.3 Exam 6 revision site (2026-10-27)
`exam-6-revision/` (Lessons 29-33): Spring Lab (Hooke's law, planets, elastic limit, live graph), Friction Lab (surfaces, push vs friction arrows, speed-time graph), Pressure Lab (P = F ÷ A, snow sinking) and a Natural Selection Lab (be the predator; survivors breed), plus the "Camouflage Safari" hidden-object bonus (tap the best-camouflaged animal in a 3D biome). Bonus mechanics so far: Exam 1 conveyor, 2 tycoon, 3 runner, 4 launch-and-land, 5 build-and-assemble, 6 hidden-object hunt; next one should be new (race, precision instrument, timing/rhythm). The source slides' variation tables 62 and 68 are deliberately wrong shuffled-matching activities; the site teaches the correct science (shoe size, arm span etc. are continuous or discontinuous per their definitions; the quiz bank avoids the ambiguous ones).

### 17.4 Stage 1 Biology Exam 1 revision site (2026-10-27)
`secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-1/biology/exam-1-revision/` (one level deeper than the Stage 2 sites, so imports use seven `../`), listed in a new `exam-revision-materials` module under Stage 1 Biology (node `url` `../exam-1-revision/`). Covers all three decks of the exam (Micro-organisms, Plant Life Cycles, Heart/Lungs/Circulation) as 9 lessons in 3 units. Labs: Yeast Balloon, Germination, Pollination, Heart (all `real:true`); bonus "Pulse Catcher" is a timing/rhythm catch (canvas, 120 s on setInterval). Booklet source `tools/booklets/s1bio1.py`, built with `python tools/make-booklets.py s1bio1`. Gotchas: a page over ~30,000px tall renders blank in the preview browser when scrolled far down (test games on a small harness page); bench/floor meshes need `envMapIntensity` ~0.15 and must not share a y with the floor plane (z-fighting). Next Stage 1 exam: pick a bonus mechanic other than Pulse Catcher.

### 18.1 Orchard Market (Primary 2 Maths M9 Sim 1, 2026-10-28) - hyper-real 3D gotchas
`sim-orchard-market-fraction-review/orchard3d.js` is a reusable local hyper-real stall kit (ACES, soft shadows, procedural wood/grass/apple textures, physically based apples, dust motes, tween + burst engines). Lessons: (1) vendored Three is r13x with `outputEncoding = sRGBEncoding`, so plain `color: 0x...` on materials renders washed-out pastel - convert with `new THREE.Color(hex).convertSRGBToLinear()` (`C()` in that file); canvas textures need `encoding = sRGBEncoding`. (2) A tween helper must cancel any running tween on the same object, or the older tween's end-position overwrites the newer one. (3) Fit the camera to aspect (`dist * 1.7/aspect` when narrow) or phones crop the scene. (4) Bonus mechanic used: hidden-object crate hunt (3D tap-to-pick plus a button/number-key route). Core mechanic id `negotiation-market` (customer orders).

### 12.17 Lesson from `sim-computer-maintenance-troubleshooting` feedback - icons must never reveal the answer (2026-11-06, standing rule)

Diego: the Symptom Detective showed a magnifying glass on the correct option and a question mark on wrong ones, making answers too easy. **In any multiple-choice or option list, every option gets an identical neutral marker (or none); never vary an icon, colour, emoji or style by correctness before the student answers.** Correct/incorrect styling appears only after a click. Check every option renderer (`o.ok ? A : B` in a template string is the tell).


---

## 19. Simulation-only activities - the fourth content type (agreed 2026-11-09, standing rule)

Diego: besides standard Discovery Labs (Sections 3-5, 14) and External Simulation Activities (Section 16), the site now has **"simulation-only"** activities: quick (~5 minute) explore-and-learn simulations with **no** Orient/Hypothesis/Record/Explain/Apply stages and no teacher-marked questions. The student plays with an in-house simulation, then answers an **auto-marked quiz** and downloads a **PDF** (counts towards the grade). Use this type when Diego sends a slide/topic and says "simulation-only".

- **Look: modern, gamified, hyper-real 3D (corrected 2026-11-09).** Diego rejected the flat SVG/PhET version as "cutre": simulation-only activities follow Section 18 in full - a real-time PBR Three.js scene (ACES, soft shadows, procedural environment, canvas textures, particles, orbit + station camera presets) with a dark glass gamified HUD (XP bar, ranks, mission chips, "mission complete" banner, +XP pops). Game state never depends on the 3D layer (scene only reads state; timers use `setInterval`/wall-clock), and controls work without WebGL. Never ship flat 2D diagrams for this type.
- **Mechanics:** `engine/external-activity.js` is shared. `config.kind = "simulation-only"`, and `activity.html` calls `mountExternalActivity({ simulation: (host, api) => ... })`; `api.state` is persisted per activity (round/tab/progress must live there), `api.save()` saves. The sim records `state.explored[key] = true`; `config.exploreLabels` (key -> text, with an `es` mirror) is printed in the PDF as "What the student explored".
- **Quiz:** 8-10 `mc`/`multi` questions, concept-level (never the interface), age-calibrated, every answer findable in the simulation, correct answers varied in position (this engine does not shuffle). **Spanish is mandatory** (`config.es`, `L(en, es)` in the page script). No `mechanic` field; `subjects.json` node gets `"kind": "simulation-only"` (nav shows a SIMULATION-ONLY meta label).
- **Not required for this type** (explicit by Diego): hypothesis/results/analysis stages, the 10-stage method rail, a separate bonus arcade round, the real-photo labelling activity. Still required: 3D + gamification (above), Spanish, accessibility (keyboard-operable controls, reduced-motion respected, no flashing), phone/tablet layout, no fail state, evidence PDF, learningFocus.
- **Reference:** `primary/computer-skills/primary-2-computer-skills/sim-cpu-memory-storage/` (3D motherboard arena: CPU race, RAM crash, storage vault, power cycle).
- **Leap Science default (agreed 2026-12-07, standing rule):** every Leap Science (Leap One/Leap Two, ages 7-8, early readers) Discovery Lab is **simulation-only** unless Diego explicitly asks for another type. Keep text minimal, mission-based, 3D, real photos, with game moments inside the sim plus the Mystery bonus game card. References: `primary/leap-science/module-18-cold-blooded-animals/sim-cold-blooded-rangers/`, `primary/leap-science/module-19-compared-anatomy/sim-body-detectives/`. Each new Leap module needs a link node under `leap-one` in `subjects.json` plus the real module under the hidden `leap-science` course.

### 12.18 Lessons from `sim-greenhouse-business-tycoon` feedback (2026-11-10, standing rules)
- **Simulation thumbnails are a real screenshot of the running simulation (its best moment), never a drawn SVG badge or stock art.** Capture it from the live 3D scene at daytime with the HUD text hidden, save as `thumbnail.jpg` in the activity folder, set `thumbnail` in `subjects.json`, and remove that sim's entry from `assets/tile-photos/credits.json` (a tile photo takes precedence over `thumbnail`). Everywhere else use real photos, not drawn icons.
- **Controls must never need scrolling away from the 3D view.** Layout is a sticky left column (stats, 3D view, camera buttons, main action button) beside a scrolling controls column; on phones the sticky block stays under the site header (`top` = header height) and is kept short. Do not put `overflow:hidden` on an ancestor of a sticky block (use `overflow:clip`).
- **Explanations live behind "?" buttons** (`H()` helper, `aria-expanded`), not as always-visible paragraphs.
- **Money must visibly move**: show per-day running costs ticking off cash, and pay sales in stages (customers at a farm shop stall, then a collection van) so cash rises when goods are sold, not instantly.
- **Currency is dollars ($)** in Discovery Lab simulations unless a task says otherwise.
- **Publish only to morehumaned.com**: one `tools/sync-to-morehumaned.sh` per task (rapid repeated pushes cancel each other's Pages builds), and give the morehumaned.com link.
- **Greenhouse Tycoon v2.1 (2026-11-10):** the sim is an empire builder (empty farm -> outdoor field -> polytunnels/glasshouses -> 4-level farm shop that starts as a trestle table -> upgrades). Marketing = student-named adverts (roadside sign, radio, newspaper, magazine, TV, social) with frequency levels and a captioned, soundless "ad studio" player; supermarket deals are negotiated (offer, one counter, then walk-away; too-cheap deals raise an alert because price < cost per kg). Reuse these patterns for any business-style simulation.
- **Selective Breeding Ranch (IGCSE Bio 5b, 2026-11-16):** simulation-only business sim where genetics drives profit (traits 0-100, offspring = mid-parent + variation, inbreeding penalty, A.I. studs, cross-pollination, supermarkets grading looks/flavour/health). Files: `ranch-model.js` (pure rules), `ranch-scene.js` (3D, raycast click-to-select with a drag-travel threshold), HUD inline in `activity.html`. Clicking animals/plants/buildings in the 3D scene selects them; every action also has a button route.

### 12.18b Every navigation tile gets a real photo (Diego, 2026-12-09, standing default)
No tile (level, term/semester, module, link node, simulation without its own thumbnail) may ship with the plain flask placeholder. Whenever a node is added to or moved in `subjects.json`, add a search term for it in `Q` of `tools/fetch-tile-photos.py`, run it (`--redo <id>` to limit it to that node), check the photos by eye, and re-key `assets/tile-photos/credits.json` when a node's path changes (credits are keyed by path). Never let the fetcher overwrite a simulation that already has its own screenshot thumbnail.

### 12.19 Lesson from `sim-identidad-y-estilo` feedback - pickers must not exclude the student's own country (2026-11-19, standing rule)
A student could not find Japan in the Unit 1 "Mi Intro" country picker. **Any picker where students describe themselves (country, city, job, language) must offer a broad, alphabetised list AND an "Other (type it)" free-text route**, so no student is ever unable to say who they are. Applied to Unit 1 (about 50 countries + Other) and Unit 2 (more cities). Check this in every future Spanish unit builder.

---

## 20. Location-aware simulations: units and hemisphere (agreed 2026-11-23, standing rule)

Student feedback: a simulation should adapt to where the student is. In the USA use US customary (imperial) units; everywhere else use metric. Southern-hemisphere students must not be taught "June = summer".

- **Shared module: `engine/locale.js`** (no network, no tracking). It guesses from the device time zone, the same way `engine/weather.js` does, and the student can override both choices in the accessibility panel (`dl-units`: auto/metric/us, `dl-hemi`: auto/north/south, stored per device; changing either reloads the page). It sets `data-units` and `data-hemisphere` on `<html>`.
- **Compute in SI, convert only at display.** Models, trial logs and marking use metric. Anything a student reads goes through `fmtTemp`, `fmtLengthM/Cm`, `fmtDistanceKm`, `fmtMassKg/G`, `fmtVolumeL`, `fmtSpeedKmh`, `fmtAreaM2`, `fmtPressureKPa`. Science-standard SI units (N, J, W, mol, s, V, A) are never converted. Do not hardcode "°C", "km", "kg", "litres" in student-facing text of a new simulation.
- **Hemisphere:** use `hemisphere()`, `seasonOfMonth()`, `seasonMonths()`, `summerSolsticeMonth()`, `noonSunDirection()`; never state "June is summer", "the Sun is in the south at noon", "winter is Dec-Feb", or a compass direction for the Sun/seasons/stars/moon phases/Coriolis as fact for everyone. Default city/example = the student's hemisphere; keep both hemispheres visible when comparing is the lesson (Sun & Seasons does).
- **Also take into account where relevant:** date format (month/day for US, day/month elsewhere, via `toLocaleDateString`), decimal comma in Spanish (already via language), currency symbol where a sim uses money ($ stays default per 12.18 unless a task says otherwise), school-year/term wording, local weather chip (already unit-aware).
- **Assessment safety:** if a quiz/numeric question's correct answer depends on a unit, either keep the question in the unit the curriculum uses (state it explicitly, and accept both) or convert the expected value with the same `fmt*` helper. `marking.json` and PDF evidence always record the metric value plus the displayed unit. Never change a question's meaning silently.
- **Checklist for every new sim (add to the §11 pre-flight):** grep your activity for hardcoded units and season/month claims; test it once with `localStorage.setItem("dl-units","us")` and `dl-hemi` = `south`.
- **Automatic display conversion (built 2026-11-23, opt-in).** Put `data-unit-convert` on `<html>` of an activity and, for a US student, `engine/locale.js` rewrites metric quantities in the page text (also text added later, e.g. quiz options built by JS) to "68 °F (20 °C)": US value first, original metric kept in brackets so answers, marking and the curriculum still line up. It handles ranges ("18 and 26 °C"), Spanish decimal commas, and skips changes/differences ("rises by 6 °C"), already-converted text, inputs, scripts, canvases and `[data-unit-lock]`. It does NOT reach canvas/WebGL text: use `fmt*()` there. Do NOT opt in sims where the measurement itself is the lesson (primary maths lengths/perimeter/fractions, lab-volume sims, command-words/past papers, controlled-variable labs like Mission Blue Planet at 15 °C). New everyday-context sims should opt in by default; test with `localStorage.setItem("dl-units","us")`.
- **Opted in (2026-11-23):** dew-point-chasers, ext-precipitation-simulator-noaa, solar-forge, grid-commander, carbon-climb, ocean-power-grid (+free-play), cuvier-deep-dive, digestive-journey, seed-germination-lab, greenhouse-business-tycoon, orbit-architects, sun-seasons-tides, computer-maintenance-troubleshooting. Deliberately not opted in: primary maths sims, acid/pH labs, command-words, mission-blue-planet, revision sites (metric is the exam standard). **Hemisphere audit done 2026-11-23** (grep of every sim for seasons, months, sun/compass direction, moon, Coriolis): fixed sun-seasons-tides (default city, solstice labels), greenhouse-business-tycoon (game year starts at the coldest day, so month labels shift by 6 for southern students) and solar-forge house panel (window orientation text follows the student hemisphere). Everything else only says "winter/summer" generically or names a country explicitly (Spanish unit 4), which is correct everywhere. Re-run this grep for any new sim that models seasons.

---

## 21. Adaptive Levels (L1-L5) and personalised PDFs (agreed 2026-11-23, standing rules)

### 21.1 Adaptive Levels - for NEW simulations only (existing sims are not retrofitted)
Students should each get questions pitched at their own level, and every student must have an equal chance of reaching 100%.
- **Five levels, L1-L5, by how much support a student needs.** L1 = most support, L5 = least support / most challenge. Internal and teacher-facing name: "Adaptive Levels (L1-L5)". **Never show students "easy/hard" or "ability" wording.** Students see neutral, positive, themed level names (never "lowest"), and L1 must never feel babyish.
- **The system places the student; the student does not choose** in graded (Assessed) work. Unless a level was chosen (teacher `?level=` or the student's own pick in Formative mode, which then applies from the first question), everyone starts with the same short opening set at L3 (the early Observation/Question/Hypothesis answers plus the first auto-marked items are the signals). The level then moves one step at a time from the last few answers together (never one answer alone), and a student can climb back up after a stumble. Self-choice of level exists ONLY in practice/Formative mode, where no grade depends on it, and even there a short warm-up recommends a level. A teacher can override with `?level=1..5` in the link.
- **Equity, not equality: every level is marked out of 100%, with NO cap and NO score penalty for a lower level.** 100% at L1 must take the same real mastery of that level's targets as 100% at L5 (calibrate with a few identical anchor questions shared across levels). The level is recorded next to the grade, never subtracted from it. A student scoring very high on a level gets a gentle "ready for the next level?" prompt, not a penalty. Deliberately answering wrongly early to be placed lower is the one remaining loophole: mitigate by weighting the opening set most, and by printing the level path in the teacher PDF. Say so honestly; never call this exam-proof (it is client-side, like Assessed Mode).
- **What adapts:** the auto-marked Knowledge Check (a bank tagged L1-L5, about 2-3 questions per level per slot, each with an `es` version) and the support around the written Explain/Apply (sentence starters, hints). The written questions and their `markingScheme` stay single-level so marking stays consistent. The hands-on Investigate stays the same for everyone (extra hints only). No fail state, no time penalty, Spanish and the accessibility rules apply to every level.
- **BUILT 2026-11-23 in `engine/engine.js` (engine v24); schema:**
  - `config.adaptiveLevels = { "enabled": true, "startLevel": 3, "openingSlots": 2, "names": { "en": [5 names], "es": [5 names] } }` (names optional; defaults Explorer / Navigator / Pathfinder / Trailblazer / Pioneer, Spanish equivalents).
  - `config.knowledgeCheckBank = [ { "id", "slot", "level": 1-5 (or 0 = shown at every level, an anchor), ...normal question fields incl. answer/explain } ]`. Items sharing a `slot` are variants of the same question; the student gets ONE per slot, the closest level to theirs (ties go to the lower level). Slots are served in order of first appearance. Replace `knowledgeCheck` with the bank for an adaptive sim (`es` blocks merge by item id as usual). Aim for 5+ slots so the level has room to move.
  - Placement: the first `openingSlots` slots are served at `startLevel` to everyone. Signals: `config.question.answer` and `config.predict.answer` (if the author sets them) count at the start; then each quiz answer. A correct answer after a correct answer = up one level; wrong after wrong = down one (sliding window of two; mixed results hold the level). Students see a neutral "Your level: <name>" chip, never "easy/hard".
  - Overrides: `?level=1..5` in the URL fixes the level (recorded as "teacher"). In Formative mode a student can pick a level or keep Automatic (recommended); in Assessed mode there is no picker. Changing level is only possible before answering.
  - State saved in `state.level / levelPath / kcPlan / signals / levelSource`; resuming after a reload restores the plan. Payload gains `adaptive_levels` and each answered item records its `level`; the teacher PDF prints the final level and path in the intro; every PDF carries the quiet "differentiated" sentence (21.2).
  - Marks never depend on level: every item is 1 mark unless set, and the percentage is score/max for the items served.
  - Not yet adaptive: Explain/Apply support (sentence starters/hints) and the opening Observation/Hypothesis stages beyond the signals above. Add them when a sim needs them.
- **Pre-flight for a new sim:** author the L1-L5 bank, the anchors and the level names at design time with `learningFocus` and the rubric.

### 21.2 The PDF says the activity was differentiated (quietly)
When `config.adaptiveLevels` is set, the evidence PDF's introductory paragraph includes the sentence "This activity has been differentiated: its questions were adapted to <Name>'s level." (Spanish equivalent built in.) It is deliberately a single unobtrusive line in the normal text, enough for Diego to point to if anyone asks, not a banner. In the teacher PDF also print the student's level path.

### 21.3 Every PDF is personalised with the student's name (applies to ALL simulations, existing and new)
Implemented once in `engine/pdf-personal.js` and called from all three builders (`buildPDF`, `buildStudentPDF` in `engine/engine.js`; `buildExternalPDF` in `engine/external-activity.js`), so every existing simulation already has it:
- **Running header on every page:** "<Student name>  |  <Activity name>" with a hairline (stamped in the final page pass, `stampHeader`).
- **An opening sentence** in the About section naming the student ("This report was prepared for Felix, based on what Felix did and answered in ..."), and **a closing note** that talks to the student by first name (`introText`, `closingText`), in English and Spanish, with the tone depending on the auto-marked percentage.
- Names go through `pdfSafe()` (accents like Felix with an acute e are kept; unsupported alphabets are replaced). Any NEW PDF layout or builder must reuse these three functions; a report that names the student only in the title block is a regression. Strings live in `pdf-personal.js` (not `i18n.js`), so changing them needs only a `pdf-personal.js?v=` bump.

### 12.20 Restart button on every simulation (agreed 2026-11-24, standing rule)
A student wanted to replay a simulation while keeping the quiz already done. Every simulation now has a **restart button in the signal colour (`btn--signal`) with a restart-arrow SVG icon**, built once in the shared engine so new activities get it free: `engine/engine.js` (standard Labs: "Reset investigation", clears trials and reruns Investigate, keeps prediction and written answers, via `sim.resetInvestigation()`) and `engine/external-activity.js` (simulation-only: "Restart the simulation", clears `state.sim`, keeps quiz answers and name). Rules for new work: keep all in-sim progress in `sim.state`/`api.state` (see 12.16) so the restart really clears it, never store sim progress in a separate localStorage key, and never remove or restyle the button per activity. When the engine files change, bump the `?v=` on all activity pages (and `_template`, `_external-template`).


---

## 22. Read-aloud voices: natural, accent- and gender-selectable (agreed 2026-11-26, standing rule)

Diego: the browser's built-in voices sound "AI basic", and Spanish text must never be read by an English voice. Free only (no ElevenLabs: it is metered and this site has no server to hold a key).

- **Built once, in the shared engine:** `engine/accessibility.js` (`speak()`, panel) + `engine/natural-voice.js` + vendored Piper runtime in `engine/vendor/piper/` (onnxruntime-web, piper-phonemize; MIT). Piper neural voices run in the student's browser through WebAssembly: free, no key, text never leaves the device. The model (60-80 MB) downloads once from Hugging Face on first use and is kept in Cache Storage (the disclosed exception to "no CDN", like Google sign-in on the admin page). Any failure falls back to the browser voice automatically. Voice map: Spain es_ES sharvard (M/F), Latin America es_MX ald (M) / claude (F), British en_GB alan (M) / alba (F), American en_US ryan (M) / amy (F).
- **Only the voice options for the site language are shown** (Spanish site: Spanish accent + voice; English site: English accent + voice).
- **Student choices (saved per device in `dl-a11y-v1`):** Natural voice on/off; Spanish accent Auto/Spain/Latin America; Spanish voice Any/Female/Male; English accent Auto/British/American; English voice Any/Female/Male; test buttons. Auto accent uses the time zone.
- **Spanish text is always read by a Spanish voice**, even on an English-language page (`looksSpanish()` detects it), and English by an English voice.
- **For every new simulation:** route all read-aloud through `speak()` / `speakerButton()` from `accessibility.js`; never call `speechSynthesis` directly and never hardcode a voice or language. Any game that can make sound keeps its always-visible mute button (`setTTS`). Bump `accessibility.js?v=` on all pages when the engine changes (currently v21).
- Not verified by ear in a real browser at build time (preview was blocked); first thing to check if a student reports silence.

---

## 23. Modern game direction: Roblox / PlayStation feel (agreed 2026-11-29, standing rule)

Diego: videogames across all sites must feel like modern games (Roblox, PlayStation), not only arcade rounds. Full catalogue, build method and a portable prompt for other websites live in `docs/videogame-design-handoff.md`; read it before designing any bonus round or hero 3D scene. This adds to, never relaxes, §4, §6 and §18 (no fail state, ~2 minutes, mute button, keyboard route, reduced motion, non-WebGL fallback, Spanish, real photos on every item).

- **Prefer a character in a world over a screen with lanes.** Third-person avatar (cosmetic choice), believable physics (local capsule/gravity or vendored `cannon-es`, never a compiled physics binary), damped chase camera behind the avatar, intro fly-through, camera punch on big moments.
- **Real models for characters and props**: vendored `GLTFLoader` plus CC0/CC-BY glTF assets (Kenney, Quaternius, Poly Pizza), licence checked on each file's own page, vendored locally, credited like photos; animate with `AnimationMixer` (idle/walk/run/jump/celebrate). Vendor post-processing addons (bloom, depth of field) only when a scene needs them.
- **Quiz inside the action** (doors, platforms, NPC dialogue, boss attacks, levers), with the in-place wrong-answer hook, never a modal stop.
- **New format menu** (added to the §4 library; same "check what the course and the last 3-4 sims used" rule): obby/parkour course with question checkpoints, open hub world with NPC quests, boss battle with quiz attacks (cost time, never health), third-person adventure/escape room, creature/specimen collector, base-builder/survival-craft, tower defence, cooking/time-management, physics puzzle, turn-based concept-card duel, flight/exploration sim. Existing menu items (race, build-and-balance, auto-battler, .io arena, classic reskins, shooting gallery) still apply.
- **Progression**: XP, levels, cosmetic unlocks, badges, streaks, chapter map, clear finish screen. Cosmetic only, never a hidden difficulty.
- **Honest limit**: browser games on school Chromebooks do not match console fidelity; use the realism levers above and say so, never promise more.
- **Sound effects and music APPROVED by Diego (2026-11-29), with mute.** This supersedes §6's "read-aloud is the only sound" wording. Rules: short synthesised (Web Audio, no files) or CC0 effects and optional light music; one shared audio helper in `engine/` (build once, never per activity) with a single master switch that also silences read-aloud (`setTTS`); an always-visible mute button inside every game and sim that can make sound; start muted until the student's first tap (browser autoplay rules) and remember the choice per device; reduced-motion/quiet preference respected; no sudden loud sounds, no flashing; the mute state must be tested before shipping. Until the shared helper exists, do not hand-roll sound in an activity.
- **Pre-flight addition (§11):** name the game format, the avatar/camera approach, and the three hands-on moments at design time, and record them in the commit message.

---

## 24. Game kit and Game Quality Gate (agreed 2026-11-30, additive standing rule)

`engine/game/` (see its README) is the shared kit for game feel: `audio.js` (synth sound + master mute, also silences read-aloud), `juice.js` (shake, FOV punch, combo, pops), `quality.js` (Low/Medium/High, auto-downgrade), `assets.js` (vendored Three r128 + GLTFLoader + SkeletonUtils, model cache, credits), `physics.js` (vendored cannon-es). It adds to, never replaces, `arcade.js`/`quest3d.js`/`conveyor.js` and every rule above. New games and any game next opened use it instead of hand-rolling these pieces.

**Game Quality Gate - a game or hero 3D scene is not done until all are true (evidence = a mid-play screenshot):**
1. Real models (glTF, CC0/CC-BY, credited) for characters/key props, not only primitives; PBR + HDRI-style lighting, fog, shadows.
2. Sound via `sfx` with an always-visible `muteButton()`; streak chimes; wrong answers a soft bonk, never a buzzer.
3. Juice: camera shake/FOV punch on big moments, combo multiplier, floating feedback on every hit and miss.
4. Learning is the mechanic (quiz inside the action, concept drives physics/outcome), never a quiz gating the fun.
5. Runs on the Low tier on a weak laptop; models under ~5 MB per sim; no console errors.
6. Keyboard route, reduced-motion, non-WebGL fallback, Spanish, no fail state, ~2 minutes, still bonus-only for marks.
7. Format and mechanic differ from the last 3-4 sims (section 4 library + section 23 menu).
**Built 2026-11-30:** `controller.js` (third-person + chase camera + touch), `obby.js` (flagship "Question Climb", real CC0 Kenney models in `engine/game/models/kenney-platformer/`), first used as a second bonus option in `sim-plant-biology`. Pattern for a new sim: `import { mountObby } from ".../engine/game/obby.js?v=1"` and pass 6-8 `{q, options, answer, hook}` questions (Spanish via `L()`), or build a new format on `createController`. Models that reference `Textures/` need that folder vendored with them. Mechanic log: obby/parkour used first in Primary 2 Biology M1 - vary next time.
**Second format built 2026-11-30:** `quest-hub.js` ("Village Quests", hub world with NPC quests; `interact.js` gives triggers, dialogue and tinted NPCs), first used as a second bonus option in `sim-nutrition-and-health`. Format log so far: obby (Primary 2 Biology M1), hub-world NPC quest (Primary 1 Science M5) - pick a different format next (escape room, boss quiz, tower defence, cooking...). Delivering the wrong block never fails; carry swap is allowed so brushing past a block never blocks the right answer.
**Third format built 2026-11-30:** `cannon-quiz.js` ("Crate Cannon", aim-and-fire with real cannon-es physics), first used as a second bonus in `sim-separation-station`.
**FORMAT ROTATION IS DATA, NOT MEMORY (standing rule, Diego 2026-11-30: "I want it to be very varied"):** `engine/game/formats.json` lists every kit format, the ideas not yet built and a dated usage log. Before building any bonus round or hero game: read it, pick a format that is not in the last 3 log entries sitewide and not already used in that course, and add your log entry in the same commit. When every built format has been used recently, build a NEW one from `ideas_not_built_yet` (escape room, boss quiz, tower defence, cooking, flight/vehicle, build-and-balance, card duel) instead of repeating - variety beats reuse.
**HUNDREDS OF GAME TYPES, honestly (Diego 2026-11-30: "I want hundreds of types of videogames, not just three"):** variety comes from combining, not from hundreds of codebases. `formats.json` now defines the axes: ~35 planned mechanics x 16 twists x 20 worlds x 9 quiz-integration styles = thousands of distinct DNA combinations. Build order: add a new mechanic module to the kit roughly every few sims (each one reuses controller/interact/physics/audio/juice, so a new mechanic is far cheaper than a new engine), and make every other game a re-skin/recombination (new world, twist and quiz-in style) driven by data. Log each game's DNA. Do not claim "hundreds built" - say how many mechanics exist and how many DNA combinations have actually shipped.
**UNPREDICTABILITY (Diego 2026-11-30: "I don't want students to find a pattern or see things repeat; I want them excited about which one will be next"):** six kit formats now exist (obby, hub-quest, crate-cannon, boss-quiz, door-runner, treasure-hunt) and ALL take the same question schema, so sims should offer the **Mystery picker** (`engine/game/mystery.js`, `mountMystery`) instead of one fixed format: random per play, never one of the student's last 3 (per-device memory), random sky colours, a "what will it be?" reveal, and replay draws a new game. Plant Biology, Nutrition and Health and Separation Station already use it. New mechanics must be added to `mystery.js` FORMATS so the pool grows; the bigger the pool the less any pattern shows. Never hard-wire one format into a new sim's bonus round.
**Eighteen kit games now in the Mystery pool** (obby, hub-quest, crate-cannon, boss-quiz, door-runner, treasure-hunt, claw-machine, pop-up-garden, marble-tilt, balloon-shoot, crate-push, hopper-drop, flashlight-night, prize-wheel, basket-catch, sky-glider, maze-walk, elevator-express). WORLDS + PACE added 2026-11-30 (11 art directions; Chill/Normal/Turbo) and, 2026-12-01 (Diego: "faster, more exciting and more variety"), a speed-bonus clock + combo banners + per-play TWISTS + shuffled questions/options (kit import stamp ?v=22 - bump every kit import together; see engine/game/README.md). 2026-12-01: two REAL non-pick-one interactions, Sort Line (drag into order) and Match Board (link pairs), offered by Mystery only when a sim's bonus bank has `order`/`match` items - add such items to every new sim's bonus questions (done 2026-12-01 for all 10 existing Mystery-card sims). 2026-12-01: floating-islet set-dressing from CC0 city/racing/fps packs per world, and question shapes (tf/num/order/match) expanded fresh each play. **The Mystery game is the optional bonus game AFTER the simulation, never the simulation itself: every new sim still needs its own Investigate stage with the three hands-on moments, plus a mysteryCard with its OWN bonus questions.** KNOWN WEAKNESS (Diego 2026-11-30: similar-looking and slow; they are prototypes; see formats.json `known_weaknesses`): they feel visually similar and are nearly all pick-one-of-N; the next kit work is distinct art direction per game, more CC0 model packs and other question shapes, NOT more pick-one games, plus three older shared genres not yet in the pool. **Rolling the Mystery bonus into a sim = one `mysteryCard(...)` call** with 6 bonus-specific concept questions (en+es), inserted after the sim's existing bonus container; never reuse the assessed Knowledge Check questions (answer leak); pass `exclude:["cannon"]` etc. when the sim already has that game. Sims with the Mystery card: plant-biology, nutrition-and-health, separation-station, five-kingdoms-sorter, solar-power-station, plant-highway-lab, seed-germination-lab (English only), fraction-training-camp, orbit-architects, mission-blue-planet - i.e. every sim that had an arcade bonus round. For a NEW sim, add the card by default. Games that need pointer testing: use projected coordinates + dispatched pointer events, since the preview only advances frames on screenshots.
Still to build into the kit: bloom addon, more CC0 packs (other characters, nature, space, city), the three older genres into the pool, and the planned mechanics in `formats.json`.

### 12.22 Never tell students there is "no penalty" (Diego, 2026-12-07, standing rule)
Quizzes award marks, so "no penalty" reads as a false promise about grades. In any student-facing text, voice clip or
toast, never write "no penalty", "no penalties", "sin penalización" or "sin castigo". Say what actually happens
instead: "try again as many times as you like", "this game isn't marked", "no lives to lose", "take your time".
(The design rule itself, no fail states and no time pressure, is unchanged; only the wording to students changes.)

### 12.21 Lesson from student feedback - the correct option must not be the longest (2026-12-01, standing rule)
Students guessed Observation/Question/Hypothesis (and quiz) answers because the right option was usually the one with the most text. For every NEW full Discovery Lab simulation (and any existing one when next opened):
- **Write the 4 options at similar length** (within roughly 25% of each other). The correct option must not be the longest, and wrong options must be as specific and detailed as the right one (add a plausible clause to distractors rather than trimming the answer). Across a sim, the longest option should land on wrong answers about as often as on right ones.
- Applies to `question`, `predict` (Hypothesis), `knowledgeCheck` and `knowledgeCheckBank` items, in English and in the `es` block.
- **Check with `python tools/check-option-length.py` before flipping a sim to live**; it must report 0 flagged for that activity. (First run 2026-12-01 flagged 160 of 700 mc items sitewide: existing backlog, fix when next touching each sim.)

### 24.1 Portable game kit repo (agreed 2026-12-02, standing rule)
The kit is also published as its own repo, `EducaDUG/game-kit` (public), so other projects (not Discovery Lab) can use the same games. **Discovery Lab stays the source of truth: never edit the kit in the other repo.** After ANY change under `engine/game/` (or the vendored three/cannon files it uses), run `bash tools/sync-game-kit.sh` in the same task, after the usual push and `tools/sync-to-morehumaned.sh`. The script copies `engine/game` + `engine/vendor/{three.min.js,three-addons,cannon}` and the files in `tools/game-kit-files/` (README, `install.sh`, `CLAUDE-BLOCK.md`) to the repo. Other projects install/update with `bash <(curl -fsSL https://raw.githubusercontent.com/EducaDUG/game-kit/main/install.sh)` and paste `CLAUDE-BLOCK.md` into their own CLAUDE.md. The kit has only one optional coupling to this site (`audio.js` dynamically imports `../accessibility.js` so muting also silences read-aloud; missing is fine). Tested standalone 2026-12-02 (installed into an empty folder, Mystery game ran). Kit import stamp is now `?v=22`.

**Every new game, format, world, twist, question shape or model pack goes into the kit and the shared repo (agreed 2026-12-02, standing rule).** Whenever a new game or kit improvement is designed or built, in any session: (1) build it inside `engine/game/` (a new `*-quiz.js` module, registered in `mystery.js` FORMATS, logged in `formats.json`, with a `*-demo.html`), never as a one-off inside a single sim; (2) bump the kit `?v=` stamp everywhere; (3) in the same task run `tools/sync-game-kit.sh` so `EducaDUG/game-kit` has it; (4) tell Diego it is published and that other projects get it by re-running `install.sh`. A game is not "done" until it is in the repo. If a game is built while working in another project, copy it back into Discovery Lab's `engine/game/` first (Discovery Lab stays the source of truth), then sync. This is also a step in the section 11 pre-flight for any new simulation that adds a game.

---

## 25. Trailer for every simulation (agreed 2026-12-07, standing rule)

Every new Discovery Lab (and any existing one after a round of changes) gets a ~45-55 s trailer in English and Spanish,
built with `tools/trailer/` (see its README): recorded from the live sim, voiceover, one bold headline per clip labelled
with the scientific-method step (Observe, Question, Experiment, Hypothesis & test, Analyse, Conclude & share), music,
end card "<Sim name> · Discovery Lab". Tone: warm, competent educator, soft-selling; mention skills, fun learning, the
PDF evidence for any LMS/families, English and Spanish. Files `trailer-en.mp4`/`trailer-es.mp4` in the activity folder
plus `config.trailer`; the shared button is `engine/trailer.js`. YouTube (MoreHuman Ed channel, title
"<Sim name> - Discovery Lab"): connected 2026-12-07 via `tools/trailer/youtube_upload.py` (OAuth token in
%APPDATA%\discovery-lab, outside the repo; Claude's sandbox cannot read it, so Diego runs one line).
**ALWAYS show Diego the finished trailers in the chat (SendUserFile, display render, both languages) the moment they are built, before the upload step; never just mention a file path (Diego, 2026-12-16).**
**Standing rule (Diego, 2026-12-07): every new Discovery Lab ships as ONE package, without being asked:**
(1) the sim; (2) EN+ES trailers in the activity folder, sent to Diego with SendUserFile to download; (3)
`tools/trailer/meta/<sim>-en.txt`/`-es.txt` descriptions + `tools/trailer/upload-<sim>.ps1` (UTF-8 with BOM, starts
with `Set-Location` to the repo so it runs from any folder; pattern: `upload-circuit-workshop.ps1`); (4) **Claude runs the
upload itself** (PowerShell tool, sandbox disabled, which can read the saved token; Diego 2026-12-07: no manual step), fills
`youtube_en`/`youtube_es` in config, pushes, syncs and gives Diego the YouTube links; (5) Diego posts the LinkedIn draft
himself with the MP4 attached (Claude does not post to LinkedIn). Ask Diego only if the Google sign-in has expired. Uploads default to Public (Diego, 2026-12-07); YouTube may force them Private until the Google project passes its API audit. Sign-in may need redoing
about every 7 days (app in Testing mode).
**Trailer quality checklist (all of Diego's trailer feedback, 2026-12-07; details in `tools/trailer/README.md`):**
narrated in Diego's own ElevenLabs cloned voice (`el.py`, EN + ES voice IDs, settings "B"), never the free voices unless ElevenLabs
fails; cold open of rapid 3D cuts, no static title/home shot; the 3D scene full-screen from VARIED angles (high, low,
close, top-down), never the same angle twice, cold-open footage different from main shots; smooth (GPU recording,
speed-up, never zoompan, no vibration); voice exactly in sync with what is on screen (numbered sync markers, mark after
the action); headline per clip labelled with the scientific-method step, sliding in; xfade transitions + whooshes;
music ducked under the voice; quiz shown being scrolled/answered; elegant scroll through the real generated PDF;
**THE voice, everywhere Diego's voice is used (approved by Diego 2026-12-07, do not change without asking):** English `ZafywTmbasA7EILfXk7R` ("Diego – English"), Spanish `mpOl78HfpOjaMe8SRX6a` ("Diego – Spanish 2", Peninsular), both on model `eleven_v4`, similarity 1.0 (re-confirmed 2026-12-08: Diego's wife compared 9 voice/model/similarity options side by side and picked this one as most like him; "Spanish 3" `iWWKwH7fldhbNXDPnFjZ` and `multilingual_v2` were tested and rejected). Both stability 0.5, style 0, speaker boost on, no accent tag, no pitch change, no bass cut, no de-esser; only `depuff()` (mutes pure low-frequency mic blows). All of this lives in `tools/trailer/el.py`: always generate through `el.tts()`, never call ElevenLabs another way. (History: older settings caused mic puffs, a lisp, a Latin American "c" and a voice that did not sound like Diego.); final trailer at 0.95x speed (`SLOW` in the build scripts, student feedback: cuts felt too fast); end card only ~2 s, "<Sim name> · Discovery Lab" + "by Diego Urrutia Guevara"; ~35-45 s; premium and exciting. **Music varies per trailer (Diego, 2026-12-08, standing rule):** never the same track in every video. `tools/trailer/music.py` has 9 high-energy synthesised styles (electric-house, synthwave-drive, space-arp, cinematic-epic, jungle-adventure, funk-lab, drum-and-bass, trap-hype, electro-pulse); each build script calls `music.render(sim, [best-matching styles], ...)`, which only picks a style NEVER used before (`tools/trailer/music-log.json`); every new video gets new music unless Diego asks to repeat a specific one (then pass `style=`). Match the style to the simulation's content and action; when the library is used up, compose a new style in `music.py` (it stops with an error rather than repeat). To re-render without new ElevenLabs credits, set `TRAILER_REUSE_VOICE=1`.
**Music library expanded 2026-12-22 (Diego: "you seem to be reusing lots of them").** `tools/trailer/music_more.py` adds 24 styles (upbeat, school-appropriate, modern, never harsh), each tagged with an age band; `music.py` has 54 in total. Pick by AGE first, subject second, and still never reuse a style (the `music-log.json` rule): ages 6-8 playground-pop, toy-box-march, rainy-day-skip, jelly-bean-ska; ages 8-11 treasure-map, robot-parade, bossa-explorer, sunrise-acoustic; ages 11-14 lofi-study, future-bass-lift, tropical-house, indie-clap, chiptune-quest, folk-jig; ages 14-18 deep-focus-house, neo-soul-keys, minimal-tech, uk-garage-shuffle, documentary-strings, alt-rock-drive, afrobeat-lab, flamenco-pop (Spanish), piano-pulse, disco-funk-lift. `python music.py <dir>` writes a preview of every style. When these run out, add more to `music_more.py`.
**120 music styles, new song for every new simulation (Diego, 2026-12-22).** `tools/trailer/music_gen.py` adds 65 recipe-driven styles (one `add(...)` line each: tempo, scale, progression, groove, bass, chord and melody instruments; the tune is composed from the style name), on top of `music.py` (30) and `music_more.py` (24). `music.render()` now REFUSES to reuse a style that another video already used (set `MUSIC_ALLOW_REUSE=1` only if Diego asks for that exact track), so a new build script must simply omit `style=` and pass an age/subject-matched `prefer` list (descriptions start with the age band, e.g. "AGES 6-8"). Never hard-code `style=` in a script for a NEW simulation. When all 120 are used, add more recipes to `music_gen.py`.
**Electro sound (Diego, 2026-12-23: "less like a xylophone, more exciting, real electro modern music").** The 65 recipe styles in `music_gen.py` are now produced by `tools/trailer/music_electro.py` (festival style, Avicii / David Guetta reference, Diego 2026-12-23: plucky syncopated chords, offbeat sub bass, snare-roll builds into drops carried by a bright supersaw lead, sidechain pump, no organ-like sustained keys; four-on-the-floor kick, claps, open hats, sidechain pump, risers, crashes). `music.pick()` now chooses from these electro styles FIRST for every new trailer (prefer-list matches within them, then the rest of them), only falling back to older styles when all 65 are used. Never go back to marimba/glock/xylophone timbres for new styles; new styles must use the electro rig. The 54 older styles in `music.py`/`music_more.py` keep their original sounds.
**Credit budget (2026-12-07): narration at most ~350 characters per language (~700 per EN+ES pair)** so ~43 trailers a month fit the ElevenLabs Starter plan (40,000 credits); check with len() before calling ElevenLabs, and never regenerate audio that has not changed. ElevenLabs is for trailers only; in-sim read-aloud stays on the free Piper voices (CLAUDE.md 22). Then:
MP4s in the activity folder, Trailer button (`config.trailer`), YouTube upload, short link in the description.
**Trailer hosting (Diego, 2026-12-31):** the published site does not carry trailer videos. `tools/sync-to-morehumaned.sh` uploads new or changed ones to Cloudflare R2 (`tools/trailer/r2_upload.py`, served at media.morehumaned.com) and leaves out only those confirmed there; keep the MP4s committed in the activity folder as before. Free up to 10 GB: tell Diego at 7 GB.
**Stand-in voice register (Diego, 2026-12-27, standing rule):** any trailer narrated by anything other than Diego's ElevenLabs voice goes into `tools/trailer/stand-in-voice.json` in the same commit. When credits renew, re-record every entry with `redone: false`, re-upload (the YouTube link changes), update the config and mark it done.
**Ask Mr Guevara (built 2026-12-07, every activity type):** `engine/ask-guevara.js`, called from `engine/engine.js`
("full") and `engine/external-activity.js` ("simulation-only"/"external"). A button opens a panel: "Start here" steps
(`config.startHere.steps`, else `config.whatToDo`) read by the free voices, a "Show me where to start" glow on
`config.startHere.target` (a CSS selector), and 4 answers in Diego's recorded voice (`engine/ask/<id>-<lang>.mp3`,
texts in `engine/ask/clips.json`, recorded ONCE with `tools/trailer/make-ask-clips.py`; new activities cost 0
credits). **For every new activity set `startHere` (3-4 short steps in `whatToDo` or `startHere.steps`, plus `target`
= its first control), in `es` too.** Full labs also now show the Trailer button.
**LinkedIn draft (2026-12-07, part of the same package):** every new sim also gets a LinkedIn post draft,
`docs/linkedin/<sim>.md`, written to `docs/linkedin/STYLE.md`, pasted to Diego in chat (he posts it himself).
**Short links (2026-12-07):** YouTube shows only ~42 characters of a link, so descriptions use
`https://morehumaned.com/dl/<slug>` (slug max 14 chars). Run `python tools/make-short-links.py` after adding a sim: it
assigns a stable slug in `data/short-links.json` (rename an unclear one by hand before sharing; never after) and writes
`dl/<slug>/index.html` redirects. `tools/sync-to-morehumaned.sh` moves `dl/` to the TOP of morehumaned-site (the one
folder outside `discovery-lab/` Diego approved). Fix an old description with `youtube_upload.py --update <id> --desc-file`.
Not yet wired into `engine/engine.js` (full Discovery Labs): add `addTrailerButton` there the first time a full lab needs it.
Roadmap: `docs/roadmap-2026-12.md`.

---

## 26. Connecting Discovery Lab with MoreHumanEd (agreed 2026-12-08, standing rule)

MoreHumanEd (https://morehumaned.com) explains the ideas behind human learning and thinking; Discovery Lab puts them into practice. The goal is educational value (theory -> experience), not link counts or traffic.

- **Registry:** `data/morehumaned-links.json` (hand-curated links + status `proposed`/`live`/`backlog`) is merged with `subjects.json` and each `config.json` (`learningFocus.skills`, `orient.objective`) by `python tools/build-connection-registry.py` into `data/morehumaned-connections.json` (title, URL, purpose, skills, thinking processes, MoreHumanEd links). Run it after adding/changing activities; never re-review the whole collection from scratch, use the registry.
- **Links always go to a specific activity URL, never the Discovery Lab home,** each with one line saying what visitors can explore or practise (headings like "Try it in practice", "Explore a practical example"). Verify the activity first and check the URL returns 200. No outcome claims.
- **Never edit MoreHumanEd from here.** Its pages are generated by its own `tools/generate-pages.py` and its AGENTS.md forbids hand edits; the sync script only touches `discovery-lab/` and `dl/`. Instead write a brief in `docs/morehumaned/<date>-*.md` (page, location, exact EN + ES wording, verified URL, rationale) for the MoreHumanEd project, and mark the link `proposed`; flip to `live` only after seeing it on morehumaned.com.
- **Reciprocal links** from Discovery Lab to MoreHumanEd only to a specific idea page, unobtrusive, never interrupting an activity, and without changing architecture, navigation or design. (None yet: MoreHumanEd has no individual idea pages as of 2026-12-08.)
- **Future-publication ideas** (title, capability, why, activities, diagram/dashboard idea, video idea) go in the brief's backlog section, for Diego's approval. Never publish articles automatically.
- **Publication checklist, added to every new activity's §11 steps:** (1) name the skills/capabilities practised; (2) review the current MoreHumanEd site; (3) find contextual link opportunities; (4) write or update the brief; (5) note future-publication ideas; (6) update `morehumaned-links.json` and rerun the registry script; (7) verify the URLs; (8) report the connections briefly to Diego.
- First full review: `docs/morehumaned/2026-12-08-connections-brief.md` (5 proposed links on the home page themes, 5 backlog ideas).

### 25.1 Diego's trailer/post feedback, 2026-12-10 (standing rules)
- **Never write "in English and Spanish" (or "bilingual") in LinkedIn drafts, YouTube descriptions, trailer voice lines or blurbs.** The site is bilingual by default; it is not a selling point to repeat. Spanish voice-over still gets its own trailer.
- **Trailer music must be pleasant, never harsh.** drum-and-bass was rejected as ugly (CP4). Prefer jungle-adventure, space-arp, kids-bounce, cinematic-epic, funk-lab; avoid drum-and-bass and trap-hype unless asked. Pass `style=` explicitly when a build must differ from the logged style.
- **Voice must sound less monotonous:** `el.py` now uses stability 0.32 and style 0.12 (was 0.5 / 0). Diego asked for this change; if mic puffs return, raise stability, not style.
- **Every clickable tile needs a photo** (12.18b) including Practicals; **IGCSE Biology topics are grouped into Chapters 1-5** (chapter nodes use `url` overrides so existing folders and links stay put). Topic/sim `url` values are relative to the PAGE that lists them, not the node's own folder: verify clicking a tile, not just that the page loads.
- **No spoken "Discovery Lab" at the end of trailers (Diego, 2026-12-10).** New trailers end with no closing voice line: drop the final `("end", ..., "Discovery Lab.", ...)` narration segment (keep the silent end card and music tail) and never say "in English and Spanish" aloud. Existing trailers stay as they are. When copying a build script, delete that segment's voice text first.

---

## 27. The Discovery Lab app (agreed 2026-12-14)

`app/` is an installable app (PWA) for iPhone, Android, Windows and Mac: https://morehumaned.com/discovery-lab/app/.
It builds its circular icons from `data/subjects.json`, so new simulations appear on their own. It must keep the website's
look (Diego, 2026-12-14): paper background, slate banner, yellow/red/green-teal, Atkinson Hyperlegible, the target logo;
never a dark neon theme. Three ways to browse: School level (the site tree), Subject (`SUBJECTS`/`subjectOf`) and Theme
(`THEMES`) in `app/app.js`. For each new simulation add a glyph rule in `app/glyphs.js` and check its subject and themes.
Bump the `?v=` on `app.js`/`app.css`/`glyphs.js` when they change.
`app/DiscoveryLab.apk` is a WebView shell (`tools/android-app/`), so content updates need no new APK. Rebuild only for
shell changes: raise `versionCode`, copy `keystore.properties` from `%USERPROFILE%\dev-tools\keys\discovery-lab\`
(never commit it; updates must use the same key), `gradle assembleRelease`, copy the APK to `app/`.

---

## 28. "First time here?" mini tutorial on every simulation (Diego, 2026-12-14, standing rule)

Students of every age, ability and background must be able to start without help. `engine/first-time.js` adds a
"First time here?" button (at most 5 short steps, one at a time, optional read-aloud, never opens by itself).
Engine pages get it through `ask-guevara.js`; a hand-built page calls `addFirstTimeButton(null, "lab")`.
Keep the help buttons in ONE row under the title (First time here?, Ask Mr Guevara, trailer). Before adding any new
button, check what is already there; prefer folding it into an existing one. No new floating buttons.

Update (2026-12-14): "First time here?" is the ONLY help button; "Ask Mr Guevara" is its second tab.
Every new simulation also needs its own, different logo in `engine/logos.js` (used by the app and beside the page title).

---

## 29. Every new Discovery Lab ships with its own badge logo (Diego, 2026-12-14, standing default)

Generate it without being asked, as part of building any new simulation of any type.

- Add one entry to `LOGOS` in `engine/logos.js`, keyed by the folder name without `sim-`/`ext-`:
  `[shape, colour1, colour2, art]`, art drawn on a 200x200 canvas.
- Quality bar: a full-colour illustrated badge that shows what the student DOES in that simulation, with layered
  shapes and shading, like the existing ones. Never a single-colour line icon, never a reused picture.
- Vary the badge shape and palette from the other simulations in the same course.
- It appears automatically in the app and beside the page title. Bump the `?v=` on `logos.js` in
  `engine/sim-logo.js` and `app/app.js` (and the importers above them) when it changes.
- Before publishing: `node tools/check-logos.mjs` must pass, and look at a rendered picture of the new logo.

---

## 30. No "Module N" naming (Diego, 2026-12-14, standing rule)

To move away from the school's course architecture (IP risk), never write "Module", "Módulo" or a module number in
anything a visitor sees (web, app, simulations, PDFs, descriptions). Name a topic by its subject ("Ocean Zones and
Habitats"), a revision hub "<Short topic name> Revision Hub", and use "topic"/"tema" in running text. Existing folder
names and internal keys (`module-1-…`, `"type": "module"`, `config.module`) stay, so links and saved work keep working.
This supersedes "module" wording elsewhere in this file.

## 31. Three videogame plays per simulation per session (Diego, 2026-12-14, standing rule)

Every simulation allows each student 3 videogame plays per browser-tab session; "Play again" counts, and each
simulation has its own 3. Built once in `engine/game-limit.js`. A new activity with a game loads that script (the
template already does) and puts `data-game-play` on its start and replay buttons. A replay button that only
returns to the start card is not marked, so one game is never counted twice. Never start a round by keyboard or
timer without going through one of those buttons.

## 32. Game answer signs must always be readable (Diego, 2026-12-21, standing rule)
In-game answer signs were cut off and covered each other. In the kit: draw sign text with `fitText()` (`engine/game/common.js`),
never a local wrap loop; 3D sign games render through `st.render()` (which shrinks overlapping signs) and keep
"n/m  question" in `sh.qbox` (which lists the answers in full under the question). Test every new game with a long
single word (for example `T9#mango!Cloud7`) and take a mid-play screenshot.

## 33. Supplied graphics are standard; learn from them to design without them (Diego, 2026-12-22, standing rule)

When Diego gives pre-made graphics, animations, GIFs, diagrams or code that renders them (his ChatGPT "Astra" files), it is **standard** to build the simulation around them as they are, so it is visually appealing and exciting: run/export the source's own art and animated scenes (not a simplified redraw), show the animated scenes in the sim (e.g. a "Watch the animation" player, and in the trailer), and keep the source's look recognisable while adding interaction around it. Reference: `sim-one-breath`.

Every time, also **study how the graphics are made and record it** in `docs/graphics-lessons.md` (lighting, glow, layering, depth, palette, motion, easing, labels, loops, what is a static plate vs drawn in code). Purpose: when Diego later asks for a Discovery Lab with NO supplied graphics, **read `docs/graphics-lessons.md` first and apply those techniques** (lit-sphere molecules/planets, additive glow, painted static plate + procedural motion, pre-rendered 3D sprite sheets, colour-coded substances, leader-line labels, time-driven looping scenes) so the result matches that quality. Also check the source's licence/originality claim, credit it, and flag it to Diego.

**33.1 Keep learning (Diego, 2026-12-22).** The lessons library grows from two sources: what Diego supplies, and my own research of design experts, shader/animation write-ups and well-made educational simulations (PhET, Gizmos, CK-12, studio breakdowns). Before designing a Discovery Lab with no supplied graphics, do a short research pass for visual techniques for that topic, then record each technique and its source in `docs/graphics-lessons.md`. Learn techniques only: never copy others' art, code or assets; anything reused must be licence-checked and credited, and flagged to Diego. Knowledge exists only if written to those files, so write it down every time.

### 25.2 Trailers mention the scientific method (Diego, 2026-12-23, standing rule)
Every trailer voice-over says that Discovery Lab simulations follow the steps of the scientific method (for example "Like every Discovery Lab simulation, you follow the scientific method."), in English and Spanish, within the narration budget. Also keep trailer background music low (about volume 0.2 before ducking).

---

## 34. Game originality: a studio, not a template (Diego, 2026-12-23, standing rule)

Whenever Diego asks for a video game or interactive gaming experience, treat it as a new creative challenge. A reskin (new content, characters, textures or colours on an existing loop) is NOT a new game. Reuse engineering (renderer, physics, loaders, accessibility, audio, utilities); reinvent experiences. This adds to, and where stricter overrides, the format-rotation/Mystery rules in section 24 and section 4's library: do not default to the kit's pick-an-answer games or to `mysteryCard` just because they exist.

1. **Before designing:** read `GAME_INNOVATION_REGISTRY.md` (and `engine/game/formats.json`, memory logs). List the mechanics, interaction patterns, camera, visual styles, progression and HUD already used.
2. **Concept round:** write at least five substantially different concepts (different genre/mechanic/interaction model), score each for originality, educational fit, immersion, fun and feasibility, compare against the registry, and pick the strongest, not the easiest or the one with reusable code. Show the shortlist and the choice to Diego in a few lines.
3. **Learning is the mechanic.** The concept drives the rules, physics and consequences (natural selection by shaping survival, energy by running a city grid, anatomy by travelling through a working system). Never a multiple-choice quiz in a game costume when a mechanic would teach it; multiple valid solutions, emergent outcomes and immediate feedback preferred. Evidence for the PDF comes from logged play. Scientific accuracy is not traded for fun.
4. **Distinct art direction per game** (photoreal, cinematic, scientific visualisation, isometric, first/third person, top-down, micro/macro, cutaway, futuristic UI, procedural worlds), chosen for the subject. AAA-inspired within browser limits: WebGL2/WebGPU, PBR, custom shaders, dynamic light/shadow, volumetrics, particles, post-processing, skeletal animation, camera inertia, FOV effects, spatial audio, adaptive quality. Every effect must earn its place.
5. **Process:** concept, originality check, art direction, prototype, vertical slice, graphics and animation pass, physics/controls/feel pass, educational integration, real-browser play test (look at actual screenshots/play, not just code), performance pass, final originality and quality review. A game that merely functions is not done.
6. **Registry:** add a full entry to `GAME_INNOVATION_REGISTRY.md` (template inside) in the same commit as every new game, including similarities and what must not be repeated. If the proposal is substantially similar to a registry entry, redesign before building.
7. **Unchanged guardrails:** mute button, keyboard route, reduced motion, non-WebGL fallback, Spanish, no fail state, no flashing, phone/tablet layout, kit/`formats.json` logging and `sync-game-kit.sh` for kit modules.

## 35. Course-deck slide for every new Lab (Diego, 2026-12-29, standing rule)

Whenever Discovery Labs are built for a course that has a slide deck, add one slide per Lab to that deck in the same job, without being asked: the Lab's name, a clickable link to it, and a screenshot of one of its most exciting moments (also linked). Simulation-only Labs go after the first slides of the lesson, full Labs at the end of the lesson. If the course's deck is unknown, ask for it.

### 12.22b No bare stage (Diego, 2026-12-29)
A 3D object on a disc in an empty dark scene is a failed Lab, even if it works. Every Lab (all subjects) needs a full themed world to the horizon, a character and moving things; screenshot the Experiment stage and judge it before publishing. See DIEGO-STANDARDS 3ll.

## 36. Copyright line on every page (Diego, 2026-12-29)
Every visitor page carries the copyright line (English or Spanish with the page). It lives only in `engine/copyright.js`; never hand-write it on a page. `engine/i18n.js` imports it and `tools/add-copyright.py` adds it at publish time to any other page.

## 37. Discovery Lab Case Study - the fifth content type (agreed 2026-12-30, standing rule)
Diego: a new category for very large simulations that can take hours, saved in the browser and resumed later, with questions the same length as usual. Name it **Discovery Lab Case Study** (Spanish "Estudio de caso"), never "Study Case".
- A full Lab (sections 3, 5, 14: 10 stages, `marking.json`, PDF) whose Experiment is a long campaign game, about 2 hours. Same question budget. The game is the bonus game; no extra round.
- In `subjects.json`: `"type": "simulation"`, `"kind": "case-study"`, placed directly under the course, outside all topics. `nav.js` gives it a full-width tile labelled CASE STUDY.
- Required: autosave and resume (time never passes while away), a restart button with an "are you sure" warning that all progress is deleted, "i" help on every item, an always-visible "What to do now", decade/chapter milestones, a clear ending with a report, then optional free play. Winning is never marked.
- Deterministic scenario seed, a bot test for the game's balance (`tools/test-nature-positive.mjs`), and teacher notes listing model assumptions and limitations (`docs/nature-positive/teacher-notes.md`).
- Reference: `secondary/us-pathway/high-school/environmental-science/sim-nature-positive/`.

## 38. Supplied documents and images are suggestions: improve on them (Diego, 2026-12-30, standing rule)
- The document Diego uploads for each game is a suggestion, not a specification. Images are inspiration. Always look for something nicer, more exciting and better for learning, and build that. Where this differs from section 33 ("as they are"), this wins: keep what is strong and recognisable, then improve it.
- Keep the science accurate, cover the learning content the document asks for, and tell Diego briefly what was changed or added.
- Before every design, re-read the newest, most advanced rules (the latest dated sections here, `play-lab/docs/DIEGO-STANDARDS.md`, `docs/graphics-lessons.md`, `GAME_INNOVATION_REGISTRY.md`). The newer rule beats the older one.
- Keep everything learned: after each build record the new techniques and lessons in those files, and never throw earlier work or lessons away.

### 5.1 Opt-in quiz retries (2026-12-30)
When a brief asks for retries, set `checkRetries: true` in `config.json` and give each check question a `retry` clue. The first attempt is marked, both are printed in the PDF, and the right answer is not shown until the student gets it.

## 39. Life Science 7: two Labs per module and their deck slides (Diego, 2026-12-30, standing rule)
- Each module gets a **simulation-only** Lab (section 19) halfway through and a **full** Discovery Lab (sections 3, 5, 14) at the end.
- For every Lab, find out which module it belongs to from Diego's document and record it. If the document does not say, ask.
- When Diego gives the course folder, add a slide per Lab to that module's deck: the simulation-only one in the middle of the deck, the full one at the end of the module. Each slide has the Lab's name, a clickable link, and a linked screenshot of an exciting moment (section 35). Add slides for Labs built before the folder arrived too.
- The Discovery Lab chat for this course handles only Discovery Lab. Play Lab games for Life Science 7 belong to a separate chat: do not edit `play-lab` from here.
- **Slides are on hold (Diego, 2026-12-30):** do not add them until asked; the rule above still stands for later. Record each Lab's link and screenshot so the slides can be added in one pass.
- Module numbers never appear on the public site (section 30).
- **Register:** `docs/private/life-science-7-register.md` (local only, never committed) lists every Lab and its count. Read it before starting a Lab and update it when one is finished.
- **Case studies:** at the end of module 6 and of module 12 there is also a Discovery Lab Case Study (section 37). Diego briefs it when the moment comes.
- **Every Lab gets full effort:** all the detail possible and a premium feel, however many are queued. Never thin a Lab to save time or resources.

## 40. Every multiple-choice question has four options (Diego, 2026-12-31, release-blocking)
- Four options on every `mc` question in every kind of activity (quiz, Question, Hypothesis, bank items), in English and Spanish with the same option ids. Never three. This applies to simulation-only and external activities too.
- **Triple-check the marked answer** whenever questions are written or edited: (1) solve each question yourself without looking at `answer`, then compare; (2) check that no wrong option could also be argued as right; (3) take the quiz through the real page and confirm the right option scores.
- In simulation-only and external activities options are not shuffled, so vary where the right answer sits.
- `python tools/check-option-length.py` must report 0 flagged and 0 questions with fewer than 4 options before a Lab goes live.
