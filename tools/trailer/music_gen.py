"""Recipe-driven trailer music: 66 more styles (Diego, 2026-12-22: "at least 100 different music styles").

Each recipe is data: tempo, scale, chord progression, drum groove, bass pattern, chord instrument + pattern,
melody instrument, swing. The tune itself is composed from the style's name (a repeatable random motif in the
scale), so no two styles share a melody even when they share a groove. Same rules as music.py: fully
synthesised, upbeat, school-appropriate, never harsh. Together with music.py (30) and music_more.py (24)
the library has 120 styles. Add a style = add one line to RECIPES.
"""
import hashlib
import numpy as np
import music_more as mm

SR = 48000
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

SCALES = {
    "major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10], "dorian": [0, 2, 3, 5, 7, 9, 10],
    "mixolydian": [0, 2, 4, 5, 7, 9, 10], "lydian": [0, 2, 4, 6, 7, 9, 11], "phrygian": [0, 1, 3, 5, 7, 8, 10],
}
PENT = {"major": [0, 2, 4, 7, 9], "minor": [0, 3, 5, 7, 10]}
PROGS = {  # scale degrees (0 = I)
    "pop": [0, 4, 5, 3], "ballad": [0, 5, 3, 4], "sad-pop": [5, 3, 0, 4], "rock": [0, 3, 4, 3], "climb": [0, 2, 3, 4],
    "dream": [0, 6, 5, 4], "lift": [0, 3, 5, 4], "vamp": [0, 3, 0, 4], "minor-i": [0, 6, 5, 6], "walk": [0, 4, 2, 3],
    "jazzy": [1, 4, 0, 5],
}
# 16-step grooves: kick, snare/clap, hat ("o" = open), plus optional extra
GROOVES = {
    "fourfloor": ("x...x...x...x...", "....x.......x...", "..o...o...o...o."),
    "backbeat":  ("x.......x.x.....", "....x.......x...", "x.x.x.x.x.x.x.x."),
    "boombap":   ("x.....x...x.....", "....x.......x...", "x.x.x.x.x.x.x.x."),
    "halftime":  ("x.......x.......", "........x.......", "x.x.x.x.x.x.x.x."),
    "twostep":   ("x.........x.....", "....x.......x...", "x.xxx.xxx.xxx.xx"),
    "afro":      ("x.....x...x.....", "....x.......x...", "xxxxxxxxxxxxxxxx"),
    "onedrop":   ("........x.......", "........x.......", "x.x.x.x.x.x.x.x."),
    "bossa":     ("x..x....x..x....", "x..x..x...x.x...", "x.x.x.x.x.x.x.x."),
    "shuffle":   ("x...x...x...x...", "....x.......x...", "x..x..x..x..x..x"),
    "dembow":    ("x...x...x...x...", "...x..x....x..x.", "x.x.x.x.x.x.x.x."),
    "march":     ("x...x...x...x...", "x.x.x.x.x.x.x.xx", "................"),
    "breaky":    ("x..x..x...x..x..", "....x.......x..x", "x.x.x.x.x.x.x.x."),
    "gentle":    ("x.......x.......", "....x.......x...", "x...x...x...x..."),
    "skip":      ("x..x..x..x..x...", "....x.......x...", "x.x.x.x.x.x.x.x."),
}
BASS = {
    "root": "x.......x.......", "bounce": "x..x..x.x..x..x.", "sync": "x..x....x.x.....", "pump": "..x...x...x...x.",
    "eights": "x.x.x.x.x.x.x.x.", "long": "x...............", "drive": "x.xxx.xxx.xxx.xx", "half": "x.......x.....x.",
}
CHORDP = {
    "sustain": "x...............", "offbeat": "..x...x...x...x.", "comp": "x..x..x...x.....", "eights": "x.x.x.x.x.x.x.x.",
    "sparse": "x.......x.......", "stabs": "x..x....x..x....", "chops": "..x.x..x..x.x..x",
}
# name: (description, bpm, scale, prog, groove, bass, chord inst, chord pattern, melody inst, swing)
R = {}
def add(name, desc, bpm, scale, prog, groove, bass, ci, cp, mi, swing=0.0):
    R[name] = (desc, bpm, scale, prog, groove, bass, ci, cp, mi, swing)

# ---- ages 6-8
add("puddle-jump", "AGES 6-8. Weather, water, outdoor play (112 bpm: marimba chords, toy tune, bouncy bass)", 112, "major", "pop", "skip", "bounce", "marimba", "stabs", "toy")
add("cartoon-chase", "AGES 6-8. Fun fast activities, sorting games (132 bpm: pizzicato chops, march snare, whistle)", 132, "major", "rock", "march", "eights", "pluck", "chops", "whistle")
add("giggle-bubbles", "AGES 6-8. Light-hearted discovery, bubbles, senses (118 bpm: glock sparkle, soft bounce)", 118, "lydian", "dream", "gentle", "bounce", "uke", "offbeat", "glock")
add("zoo-parade", "AGES 6-8. Animals, habitats, a day at the zoo (116 bpm: steel drums, hand claps)", 116, "major", "pop", "skip", "bounce", "steel", "offbeat", "steel")
add("lego-blocks", "AGES 6-8. Building, shapes, stacking, design (120 bpm: chunky toy-piano steps)", 120, "major", "climb", "march", "eights", "marimba", "sparse", "toy")
add("bedtime-stars", "AGES 6-8. Night sky, calm wonder, Moon and stars (88 bpm: soft celesta lullaby)", 88, "pent", "ballad", "gentle", "long", "pad", "sustain", "glock")
add("picnic-polka", "AGES 6-8. Food, health, picnics, sharing (126 bpm: oompah, whistle)", 126, "major", "vamp", "march", "half", "uke", "offbeat", "whistle")
add("rainbow-road", "AGES 6-8. Colours, light, art, patterns (122 bpm: rising bright arps)", 122, "major", "climb", "backbeat", "bounce", "pluck", "eights", "glock")
# ---- ages 8-11
add("wild-river", "AGES 8-11. Rivers, water cycle, geography (110 bpm: flowing marimba, hand drums)", 110, "dorian", "walk", "afro", "sync", "marimba", "comp", "marimba")
add("pirate-cove", "AGES 8-11. Maps, history, explorers, treasure (114 bpm minor sea-shanty stomp)", 114, "minor", "rock", "backbeat", "bounce", "uke", "eights", "vib")
add("space-cadets", "AGES 8-11. Rockets, planets, astronauts (124 bpm: bright synth arps)", 124, "lydian", "lift", "fourfloor", "eights", "pluck", "eights", "chip")
add("dino-dig", "AGES 8-11. Fossils, prehistory, rocks (104 bpm: tom stomps, marimba riff)", 104, "minor", "minor-i", "halftime", "root", "pad", "sparse", "marimba")
add("kitchen-lab", "AGES 8-11. Cooking, mixtures, states of matter (108 bpm: clavinet-like chops, funky bass)", 108, "mixolydian", "vamp", "boombap", "sync", "pluck", "chops", "pluck")
add("mountain-trek", "AGES 8-11. Mountains, climate zones, adventure (112 bpm acoustic strum, whistle)", 112, "major", "ballad", "backbeat", "root", "uke", "eights", "whistle")
add("pixel-park", "AGES 8-11. Early coding, algorithms, loops (136 bpm: bright 8-bit)", 136, "major", "pop", "backbeat", "eights", "pluck", "eights", "chip")
add("market-day", "AGES 8-11. Money, trade, communities, maths in life (106 bpm: reggae-pop skank)", 106, "major", "pop", "onedrop", "sync", "uke", "offbeat", "marimba")
add("bug-safari", "AGES 8-11. Insects, minibeasts, ecosystems up close (120 bpm: buzzing pluck hops)", 120, "dorian", "walk", "skip", "bounce", "pluck", "chops", "marimba")
add("lighthouse-light", "AGES 8-11. Light, reflection, shadows, optics (100 bpm: shimmering glock arps)", 100, "lydian", "dream", "gentle", "long", "pad", "sustain", "glock")
# ---- ages 11-14
add("city-skyline", "AGES 11-14. Cities, maps, population, modern geography (118 bpm: bright indie pop)", 118, "major", "lift", "backbeat", "eights", "pluck", "eights", "vib")
add("coral-groove", "AGES 11-14. Coral reefs, marine biology, climate (104 bpm: steel drum, soft house)", 104, "major", "dream", "fourfloor", "pump", "steel", "offbeat", "steel")
add("volcano-pulse", "AGES 11-14. Earth science, volcanoes, plates (96 bpm: deep toms, warm minor)", 96, "minor", "minor-i", "halftime", "long", "pad", "sustain", "marimba")
add("body-beats", "AGES 11-14. Heart, muscles, fitness, health (128 bpm: energetic pop)", 128, "major", "rock", "fourfloor", "bounce", "stabs", "stabs", "vib")
add("code-sprint", "AGES 11-14. Programming, logic, computing (126 bpm: clean synth plucks)", 126, "dorian", "vamp", "fourfloor", "eights", "pluck", "chops", "chip")
add("atom-orbit", "AGES 11-14. Atoms, particles, the periodic table (122 bpm: circling arps)", 122, "mixolydian", "lift", "twostep", "sync", "pluck", "eights", "glock")
add("sky-high", "AGES 11-14. Flight, forces, aviation, weather (124 bpm: uplifting pop-dance)", 124, "major", "climb", "fourfloor", "pump", "stabs", "offbeat", "vib")
add("weather-front", "AGES 11-14. Weather, atmosphere, climate (108 bpm: airy synths, soft beat)", 108, "dorian", "dream", "boombap", "root", "epiano", "sparse", "epiano", 0.15)
add("rainforest-rhythm", "AGES 11-14. Forests, biodiversity, food webs (110 bpm: hand drums, marimba)", 110, "major", "pop", "afro", "bounce", "marimba", "comp", "marimba")
add("recycle-run", "AGES 11-14. Sustainability, energy saving, waste (120 bpm: upbeat clap-along)", 120, "major", "pop", "backbeat", "eights", "uke", "eights", "whistle")
add("map-room", "AGES 11-14. Geography, history, civilisations (100 bpm: orchestral-pop mix)", 100, "minor", "sad-pop", "gentle", "half", "strings", "sparse", "marimba")
add("pop-quiz", "AGES 11-14. Quiz-style, challenge, fast revision (132 bpm: bright pop)", 132, "major", "pop", "backbeat", "drive", "stabs", "stabs", "glock")
# ---- ages 14-18
add("night-lab", "AGES 14-18. Chemistry, analysis, careful lab work (116 bpm: dark minimal house)", 116, "minor", "minor-i", "fourfloor", "pump", "stabs", "offbeat", "pluck")
add("quantum-leap", "AGES 14-18. Quantum, particles, advanced physics (120 bpm: glassy arps)", 120, "lydian", "lift", "twostep", "sync", "pluck", "eights", "glock")
add("data-stream", "AGES 14-18. Statistics, data, graphs (124 bpm: clicky, steady)", 124, "dorian", "vamp", "breaky", "eights", "pluck", "chops", "pluck")
add("market-forces", "AGES 14-18. Economics, business, supply and demand (110 bpm: smooth funk)", 110, "mixolydian", "jazzy", "boombap", "sync", "epiano", "comp", "epiano", 0.12)
add("debate-hall", "AGES 14-18. Humanities, argument, English, politics (104 bpm: confident, driving)", 104, "minor", "rock", "backbeat", "eights", "strings", "stabs", "vib")
add("cell-division", "AGES 14-18. Genetics, mitosis, DNA (118 bpm: splitting arps, tight drums)", 118, "major", "lift", "skip", "bounce", "pluck", "eights", "marimba")
add("tectonic", "AGES 14-18. Plate tectonics, geology, deep time (92 bpm: slow powerful pulse)", 92, "phrygian", "minor-i", "halftime", "long", "strings", "sustain", "vib")
add("climate-clock", "AGES 14-18. Climate science, sustainability (108 bpm: urgent but hopeful)", 108, "minor", "sad-pop", "fourfloor", "pump", "strings", "sustain", "pluck")
add("engine-room", "AGES 14-18. Engineering, mechanics, machines (126 bpm: driving synth-rock)", 126, "minor", "rock", "backbeat", "drive", "pluck", "eights", "chip")
add("study-hall", "AGES 14-18. Exam revision, calm focus (84 bpm: soft piano-like keys)", 84, "major", "ballad", "gentle", "long", "epiano", "sparse", "epiano", 0.1)
add("neon-circuit", "AGES 14-18. Electronics, circuits, semiconductors (122 bpm: retro synth)", 122, "minor", "vamp", "fourfloor", "eights", "pluck", "eights", "chip")
add("history-drums", "AGES 14-18. Empires, revolutions, big history (100 bpm: marching toms, strings)", 100, "minor", "walk", "march", "half", "strings", "sparse", "vib")
add("language-cafe", "AGES 14-18. Modern languages, culture, travel (102 bpm: warm bossa-pop)", 102, "major", "jazzy", "bossa", "sync", "epiano", "comp", "whistle", 0.08)
add("mind-maps", "AGES 14-18. Psychology, learning, memory (96 bpm: dreamy keys)", 96, "dorian", "dream", "gentle", "half", "epiano", "sparse", "epiano", 0.1)
add("startup-sprint", "AGES 14-18. Enterprise, design thinking, innovation (120 bpm: modern upbeat pop)", 120, "major", "lift", "fourfloor", "bounce", "stabs", "offbeat", "vib")
add("lab-notebook", "AGES 14-18. Practicals, measurement, precision (114 bpm: tidy marimba grid)", 114, "mixolydian", "vamp", "skip", "sync", "marimba", "chops", "marimba")
add("galaxy-drift", "AGES 14-18. Astrophysics, cosmology, big questions (100 bpm: wide pads, slow arps)", 100, "lydian", "dream", "halftime", "long", "pad", "sustain", "glock")
# ---- mixed / any age (variety for longer series)
add("sunny-saturday", "ANY AGE. Upbeat general learning (114 bpm: sunshine pop)", 114, "major", "pop", "backbeat", "bounce", "uke", "eights", "whistle")
add("coffee-break", "ANY AGE. Gentle, friendly explainers (94 bpm: warm jazzy pop)", 94, "major", "jazzy", "boombap", "half", "epiano", "comp", "vib", 0.12)
add("tailwind", "ANY AGE. Progress, learning journeys (118 bpm: uplifting acoustic-electro)", 118, "major", "lift", "backbeat", "pump", "uke", "eights", "vib")
add("confetti-pop", "ANY AGE. Celebrations, awards, results (126 bpm: bright party pop)", 126, "major", "climb", "fourfloor", "bounce", "stabs", "stabs", "glock")
add("cloud-nine", "ANY AGE. Light, positive, soft wonder (100 bpm: floaty synth pop)", 100, "lydian", "ballad", "gentle", "long", "pad", "sustain", "vib")
add("river-folk", "ANY AGE. Nature, outdoors, stories (108 bpm: folk strum, stomp)", 108, "mixolydian", "vamp", "backbeat", "root", "uke", "eights", "whistle")
add("rooftop-groove", "ANY AGE. Modern, cool, friendly (110 bpm: funky house-lite)", 110, "dorian", "vamp", "fourfloor", "sync", "pluck", "chops", "epiano")
add("thunder-clap", "ANY AGE. Energy, storms, forces, drama without harshness (128 bpm: toms, claps)", 128, "minor", "rock", "backbeat", "drive", "strings", "stabs", "marimba")
add("garden-party", "ANY AGE. Plants, bees, spring, festivals (112 bpm: bright marimba pop)", 112, "major", "pop", "skip", "bounce", "marimba", "offbeat", "marimba")
add("midnight-metro", "AGES 11-18. Cities at night, transport, networks (112 bpm: lantern-lit synth pop)", 112, "minor", "sad-pop", "backbeat", "eights", "pluck", "eights", "epiano")
add("harvest-moon", "ANY AGE. Seasons, farming, food (98 bpm: warm folk-pop)", 98, "major", "ballad", "backbeat", "root", "uke", "sustain", "vib")
add("jungle-gym", "AGES 6-11. Sport, movement, PE, healthy habits (130 bpm: bouncy hand-clap pop)", 130, "major", "pop", "dembow", "bounce", "uke", "offbeat", "whistle")
add("ice-cave", "AGES 11-18. Polar regions, glaciers, states of matter (90 bpm: crystalline glock, soft pad)", 90, "lydian", "dream", "halftime", "long", "pad", "sustain", "glock")
add("desert-wind", "AGES 11-18. Deserts, adaptation, Middle East/Africa geography (104 bpm: phrygian plucks)", 104, "phrygian", "minor-i", "afro", "sync", "pluck", "comp", "vib")
add("samba-science", "AGES 8-14. Fun science across subjects, Latin American flavour (108 bpm: shuffle, shakers)", 108, "major", "pop", "shuffle", "bounce", "uke", "comp", "marimba")
add("steam-engine", "AGES 11-18. Industrial revolution, energy, trains (118 bpm: chugging rhythm)", 118, "mixolydian", "rock", "march", "eights", "pluck", "eights", "vib")
add("tide-pool", "AGES 6-11. Seashore, small creatures, patience (96 bpm: gentle marimba bubbles)", 96, "pent", "ballad", "gentle", "bounce", "marimba", "sparse", "marimba")
add("rocket-fuel", "AGES 8-14. Launches, countdowns, big finishes (134 bpm: driving pop-dance)", 134, "major", "climb", "fourfloor", "drive", "stabs", "eights", "glock")

DESC = {k: v[0] for k, v in R.items()}


def _scale_notes(name, scale):
    return SCALES["major" if scale == "pent" else scale], (PENT["major"] if scale == "pent" else None)


def _motif(name, pool):
    rng = np.random.default_rng(int(hashlib.md5(name.encode()).hexdigest()[:8], 16))
    steps = sorted({0, *rng.choice(np.arange(1, 16), size=int(rng.integers(4, 8)), replace=False).tolist()})
    idx = int(rng.integers(len(pool) // 2, len(pool))); notes = []
    for _ in steps:
        idx = int(np.clip(idx + rng.choice([-2, -1, -1, 0, 1, 1, 2]), 0, len(pool) - 1)); notes.append(pool[idx])
    notes[-1] = pool[0]
    return steps, notes


def _mel(M, inst, m, d):
    if inst == "glock": return M.glock(m, max(d, .5))
    if inst == "marimba": return M.marimba(m, max(d, .3))
    if inst == "vib": return mm.vib(M, m, max(d, .2))
    if inst == "whistle": return mm.vib(M, m, max(d, .2), 6.0, 0.01, 0.1)
    if inst == "toy": return mm.toy(M, m, max(d, .3))
    if inst == "steel": return mm.steel(M, m, max(d, .4))
    if inst == "chip": return mm.chip(M, m, max(d, .15), 0.25, 5)
    if inst == "epiano": return mm.epiano(M, m, max(d, .6))
    return M.pluck(m, max(d, .2), 12)


def build(name, M, total, key):
    desc, bpm, scale, prog, groove, bass, ci, cp, mi, swing = R[name]
    beat, bar, nb = 60 / bpm, 240 / bpm, int(total / (240 / bpm)) + 2
    q = beat / 4; r0 = key + 12
    sc, pent = _scale_notes(name, scale); pool = [r0 + 12 + o + s for o in (0, 12) for s in (pent or sc)]
    steps, notes = _motif(name, pool)
    k, s, h = GROOVES[groove]; sw = lambda j: (swing * q if j % 2 else 0.0)
    for i in range(nb):
        t0 = i * bar; deg = PROGS[prog][i % 4]
        ch = [r0 + sc[deg % 7], r0 + sc[(deg + 2) % 7] + (12 if deg + 2 >= 7 else 0), r0 + sc[(deg + 4) % 7] + (12 if deg + 4 >= 7 else 0)]
        root = ch[0]
        # drums (fade in over the first bar)
        for j in range(16):
            tt = t0 + j * q + sw(j)
            if k[j] == "x" and (i >= 1 or j == 0): M.add(tt, M.kick(0.3, 48, 75), 0.22)
            if s[j] == "x" and i >= 1:
                M.add(tt, M.clap() if groove in ("fourfloor", "dembow", "twostep") else M.snare(0.14, 210), 0.1)
            if h[j] in "xo": M.add(tt, M.hat(0.3 if h[j] == "o" else 0.03, h[j] == "o"), 0.05 if h[j] == "x" else 0.06)
        # bass
        for j in range(16):
            if BASS[bass][j] == "x":
                n = root - 12 + (7 if (j // 4) % 4 == 2 and bass in ("bounce", "walk", "sync") else 0)
                M.add(t0 + j * q + sw(j), M.bass(n, beat * (1.6 if bass == "long" else .42), 1.6), 0.15)
        # chords
        for j in range(16):
            if CHORDP[cp][j] != "x": continue
            tt = t0 + j * q + sw(j)
            if ci == "pad": M.add(tt, M.pad(ch, bar * (1 if cp == "sustain" else .45), 0.4), 0.05)
            elif ci == "strings": M.add(tt, mm.strings(M, ch, bar * (1 if cp == "sustain" else .5)), 0.07)
            elif ci == "uke": M.add(tt, M.uke([m - 12 for m in ch], 0.3), 0.09)
            elif ci == "epiano": mm.ep_chord(M, tt, ch + [ch[0] + 12], beat * 1.2, 0.13, True)
            elif ci == "stabs": M.add(tt, mm.stab(M, [m + 12 for m in ch], 0.18, 14), 0.1)
            elif ci == "steel": [M.add(tt, mm.steel(M, m + 12, 0.4), 0.04) for m in ch]
            elif ci == "marimba": [M.add(tt, M.marimba(m + 12, 0.3), 0.045) for m in ch]
            else: M.add(tt, M.pluck(ch[(j // 2) % 3] + 12, 0.15, 14), 0.08)
        # tune: enters bar 1, answers with a variation every other bar
        if i >= 1:
            for st, n in zip(steps, notes):
                shift = 0 if i % 2 == 0 else (2 if scale != "pent" else 0)
                M.add(t0 + st * q + sw(st), _mel(M, mi, n + (12 if i % 4 == 3 and st > 8 else 0), q * 3), 0.09)
        if i >= 3 and i % 2: M.add(t0 + 3.5 * beat, M.glock(root + 36, 0.7), 0.06)
        if i % 4 == 3:
            for n_ in range(6): M.add(t0 + 3 * beat + n_ * beat / 6, M.snare(0.05, 260), 0.02 + 0.008 * n_)
