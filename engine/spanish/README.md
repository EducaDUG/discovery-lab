# Spanish kit
`kit.js`: createLab(host, {state, save, lang, stations, words, intro, explored, setLevel, log}).
Stations are `{id, name, run(ctx)}`; ctx.ask(item) adapts to Adaptive Level 1-5, ctx.recorder(phrase)
is record-and-compare, ctx.stage gives the Three.js helpers. Build stations into ctx.group.
