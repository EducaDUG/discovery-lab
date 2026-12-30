# Spanish kit
`kit.js`: createLab(host, {state, save, lang, stations, words, intro, explored, setLevel, log}).
Stations are `{id, name, run(ctx)}`; ctx.ask(item) adapts to Adaptive Level 1-5, ctx.recorder(phrase)
is record-and-compare, ctx.stage gives the Three.js helpers. Build stations into ctx.group.

## Spoken Spanish
Labs play pre-recorded clips from `audio/` (Castilian, Diego's ElevenLabs voice), not live speech. After adding or changing any
Spanish phrase (answer options too), add it to `tools/spanish/make-audio.py`, run it, then `tools/spanish/check-audio.py`,
and bump `manifest.json?v=` in `kit.js`. Only student-typed words fall back to live speech.

## Two voices (2026-12-30)
`audio/` is Spain, `audio-mx/` is Latin America (Mexico). Both hold every phrase of every unit, so the student can switch in any Lab
(the Voice bar in `kit.js`, kept per device). `useVoice()` only sets a Lab's starting voice. After adding phrases run both
`python tools/spanish/make-audio.py` and `python tools/spanish/make-audio.py mx`.
