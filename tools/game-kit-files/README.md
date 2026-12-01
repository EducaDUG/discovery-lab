# Game kit

Reusable 3D quiz-game kit (about 20 games, picked at random by a "Mystery" picker). Plain ES modules, no build step, no CDN.
Built and tested inside Discovery Lab; this repo is the portable copy. Do not edit it by hand: changes are made in Discovery Lab
and published here by `tools/sync-game-kit.sh`.

## Install into a project (run from the project's root)
```
bash <(curl -fsSL https://raw.githubusercontent.com/EducaDUG/game-kit/main/install.sh)
```
or, if this repo is cloned next to the project: `bash ../game-kit/install.sh .`
Running it again updates the kit to the latest version. It copies `engine/game/` and `engine/vendor/` (three.js, GLTFLoader, cannon-es).

## Use
```html
<div id="game"></div>
<script type="module">
  import { mountMystery } from "./engine/game/mystery.js?v=22";
  mountMystery(document.getElementById("game"), {
    lang: "en",
    questions: [
      { q: "Which planet is our home?", options: ["Mars", "Earth", "Venus"], answer: 1, hook: "Earth is the third planet from the Sun." },
      { type: "order", topic: "Planets", q: "Which comes {pos}?", pos: "first", items: ["Mercury", "Venus", "Earth", "Mars"], hook: "..." },
      { type: "match", topic: "Planets", q: "Which goes with {a}?", pairs: [["Mars", "red"], ["Earth", "blue"], ["Venus", "hot"]], hook: "..." }
    ]
  });
</script>
```
Serve over http (e.g. `python -m http.server`), not file://. See `engine/game/README.md`, `engine/game/formats.json` and any `*-demo.html`.

## Rules the kit follows (keep them in the host project)
No fail state; a mute button always visible; keyboard route; reduced-motion respected; a calm non-WebGL fallback;
questions in data, options shuffled; real photos/models, never emoji, for real objects. Sound and read-aloud are optional:
if the host project has `engine/accessibility.js` exporting `setTTS`, muting also silences it, otherwise nothing happens.
Bump the `?v=` number on every kit import together whenever you update the kit, or browsers serve stale code.
Models are CC0 (Kenney); credits are in each `engine/game/models/*/credits.json`.
