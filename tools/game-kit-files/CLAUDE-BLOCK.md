## Game kit (shared, from github.com/EducaDUG/game-kit)
Games in this project use the shared game kit in `engine/game/` (about 20 3D quiz games, picked at random by `mountMystery`).
- Before building any game, read `engine/game/README.md` and `engine/game/formats.json`. Do not hand-roll games or 3D effects the kit already has.
- To add games: `import { mountMystery } from "./engine/game/mystery.js?v=N"` and pass 6 questions of that site's topic
  (`{q, options, answer, hook}`, plus `order`/`match` items). Never reuse graded questions as game questions.
- Rules: no fail state, always-visible mute button, keyboard route, reduced motion, non-WebGL fallback, real photos/models (never emoji) for real objects.
- Never edit `engine/game/` here. Fixes are made in Discovery Lab and published to the kit. To update: run
  `bash <(curl -fsSL https://raw.githubusercontent.com/EducaDUG/game-kit/main/install.sh)` from the project root, then bump the `?v=` on kit imports.
