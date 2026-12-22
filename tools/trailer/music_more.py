"""24 extra trailer music styles (Diego, 2026-12-22: "build many musics, upbeat, school appropriate but modern,
very different for the subjects I teach and for ages 6 to 18").

Plugged into music.py (STYLES.update(DESC); unknown names fall through to build()). Same rules as music.py:
fully synthesised, no files, no licence issues, never harsh (drum-and-bass / trap style edges are avoided).
Each style names the age band it suits, so pick by age first, subject second:

  ages 6-8   playground-pop, toy-box-march, rainy-day-skip, jelly-bean-ska
  ages 8-11  treasure-map, robot-parade, bossa-explorer, sunrise-acoustic
  ages 11-14 lofi-study, future-bass-lift, tropical-house, indie-clap, chiptune-quest, folk-jig
  ages 14-18 deep-focus-house, neo-soul-keys, minimal-tech, uk-garage-shuffle, documentary-strings,
             alt-rock-drive, afrobeat-lab, flamenco-pop, piano-pulse, disco-funk-lift
"""
import numpy as np

SR = 48000
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

DESC = {
    "playground-pop":    "AGES 6-8. Primary science/maths/everyday life (120 bpm: handclaps, ukulele, whistle tune, bouncy bass, glock sparkle)",
    "toy-box-march":     "AGES 6-8. Counting, shapes, building, toys, first maths (124 bpm: toy-piano tune, oompah bass, snare roll, glock)",
    "rainy-day-skip":    "AGES 6-8. Weather, water, seasons, gentle nature (6/8 skipping pizzicato, soft marimba, tinkling hats)",
    "jelly-bean-ska":    "AGES 6-8. Food, colours, silly fun, party games (148 bpm ska: off-beat chops, walking bass, horn-like riff)",
    "treasure-map":      "AGES 8-11. History, geography, exploration, mysteries (108 bpm minor folk: stomp-clap, accordion-like stabs, violin tune)",
    "robot-parade":      "AGES 8-11. Computing, coding, machines, patterns (122 bpm: square-wave arps, staccato bass, bleeps)",
    "bossa-explorer":    "AGES 8-11. Spanish, languages, culture, travel, cooking (96 bpm bossa nova: clave rim, electric piano, whistle)",
    "sunrise-acoustic":  "AGES 8-11. Growth, life cycles, environment, kind positive topics (104 bpm acoustic strum, stomp-clap, rising tune)",
    "lofi-study":        "AGES 11-14. Study, reading, calm thinking, writing (80 bpm lo-fi: dusty electric piano, swung hats, vinyl crackle)",
    "future-bass-lift":  "AGES 11-14. Big ideas, energy, space, 'wow' reveals (150 bpm half-time: supersaw chords pumping, bright pluck arps)",
    "tropical-house":    "AGES 11-14. Oceans, climate, geography, sunny topics (110 bpm: steel-drum hook, shuffle, marimba chords, round bass)",
    "indie-clap":        "AGES 11-14. Biology, ecosystems, human body, teamwork (128 bpm indie pop: stomp-clap, jangly plucks, whistle hook)",
    "chiptune-quest":    "AGES 11-14. Games-based topics, maths levels, coding, retro (140 bpm 8-bit: pulse lead, triangle bass, noise drums)",
    "folk-jig":          "AGES 11-14. History, literature, myths, traditions (6/8 jig: tin-whistle tune, fiddle-like strings, stomp)",
    "deep-focus-house":  "AGES 14-18. Chemistry, physics, IGCSE/A-Level science (122 bpm deep house: min9 stabs, sub bass, off-beat hats)",
    "neo-soul-keys":     "AGES 14-18. Psychology, society, economics, reflective topics (90 bpm: laid-back electric piano 9ths, ghost-note groove)",
    "minimal-tech":      "AGES 14-18. Data, statistics, computer science, engineering (126 bpm: clicks, rim shots, one repeating motif, layers build)",
    "uk-garage-shuffle": "AGES 14-18. Fast-moving modern topics, media, technology (130 bpm 2-step: skippy kick, shuffled hats, chord stabs)",
    "documentary-strings": "AGES 14-18. Earth science, environment, history, serious big topics (100 bpm: pulsing strings, marimba piano, heartbeat, toms)",
    "alt-rock-drive":    "AGES 14-18. Forces, energy, motion, sport science, challenge (136 bpm: muted power chords, backbeat snare, crash)",
    "afrobeat-lab":      "AGES 14-18. Biology, ecology, global studies, geography (108 bpm afrobeats: 3-3-2 kick, marimba riff, rim claps)",
    "flamenco-pop":      "AGES 14-18. Spanish A-Level/IGCSE, Hispanic culture (100 bpm Phrygian: palmas claps, cajon, plucked guitar, vibrato tune)",
    "piano-pulse":       "AGES 14-18. Maths, logic, proofs, calm focus that builds (118 bpm: rolling piano-like arpeggios, drums enter, strings swell)",
    "disco-funk-lift":   "AGES 14-18. Business, enterprise, economics, upbeat modern (116 bpm nu-disco: octave bass, funk chops, string rises)",
}

# ---------------------------------------------------------------- helpers
lp = lambda x, n: np.convolve(x, np.ones(n) / n, "same")


def B(bpm, total):
    return 60 / bpm, 240 / bpm, int(total / (240 / bpm)) + 2


def vib(M, m, d, rate=5.5, depth=0.012, delay=0.12, whistle=True):
    t = M.tt(d); ramp = np.minimum(1, t / delay)
    f = hz(m) * (1 + depth * ramp * np.sin(2 * np.pi * rate * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(ph) + (0.04 if whistle else 0.35) * np.sin(2 * ph) + (0 if whistle else 0.2 * np.sin(3 * ph))
    return np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.06) * w


def strings(M, ch, d):
    t = M.tt(d); env = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.2)
    return env * lp(sum(M.saw(hz(m), t, 4, 0.01) for m in ch) / len(ch), 14)


def epiano(M, m, d=1.0, dark=False):
    t = M.tt(d); f = hz(m); I = (0.8 if dark else 1.6) * np.exp(-t * 4)
    w = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t)) * np.exp(-t * 2.4)
    w = w + 0.12 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 25)
    return np.minimum(1, t / 0.004) * w


def toy(M, m, d=0.4):
    t = M.tt(d); f = hz(m)
    return np.exp(-t * 9) * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(8 * np.pi * f * t))


def chip(M, m, d, duty=0.5, decay=3.0):
    t = M.tt(d); ph = (hz(m) * t) % 1
    return np.minimum(1, t / 0.002) * np.exp(-t * decay) * np.where(ph < duty, 1.0, -1.0) * np.minimum(1, (d - t) / 0.01)


def tri(M, m, d):
    t = M.tt(d); ph = (hz(m) * t) % 1
    return np.minimum(1, t / 0.003) * np.exp(-t * 2.0 / d) * (2 * np.abs(2 * ph - 1) - 1)


def steel(M, m, d=0.5):
    t = M.tt(d); f = hz(m)
    return np.exp(-t * 6) * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.0 * t) + 0.3 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 8))


def sub(M, m, d):
    t = M.tt(d); return np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.02) * np.sin(2 * np.pi * hz(m) * t)


def pump(sig, beat, depth=0.85, rate=9.0):
    t = np.arange(len(sig)) / SR
    return sig * (1 - depth * np.exp(-(t % beat) * rate))


def power(M, m, d, drive=4):
    t = M.tt(d); w = np.tanh(drive * (M.saw(hz(m), t, 2, 0.006) + M.saw(hz(m + 7), t, 2, 0.006)) / 2)
    return lp(w, 3) * np.exp(-t * (1.2 / d)) * np.minimum(1, t / 0.004)


def stab(M, ch, d=0.2, bright=18, sq=False):
    n = int(d * SR) + 1; out = np.zeros(n)
    for m in ch:
        w = M.pluck(m, d, bright, sq); out[:len(w)] += w[:n]
    return out / len(ch)


def ep_chord(M, s, ch, d, g, dark=False):
    for m in ch: M.add(s, epiano(M, m, d, dark), g / len(ch))


def crackle(M, bar_start, bar, g=0.02):
    for _ in range(int(bar * 9)):
        M.add(bar_start + M.rng.uniform(0, bar), np.hanning(40) * M.rng.uniform(-1, 1, 40), g)


def tri_chord(r, kind):
    return {"maj": [r, r + 4, r + 7], "min": [r, r + 3, r + 7], "maj7": [r, r + 4, r + 7, r + 11], "m7": [r, r + 3, r + 7, r + 10],
            "d7": [r, r + 4, r + 7, r + 10], "m9": [r, r + 3, r + 7, r + 10, r + 14], "maj9": [r, r + 4, r + 7, r + 11, r + 14]}[kind]


# ---------------------------------------------------------------- styles
def build(name, M, total, key):
    r0 = key + 12
    if name == "playground-pop":
        beat, bar, nb = B(120, total); roots = [0, 7, 9, 5]; tune = [12, 14, 16, 19, 16, 14, 12, 16]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; maj = [root, root + 4, root + 7]
            M.add(s, M.pad(maj, bar), 0.04)
            for j in range(4):
                b = s + j * beat
                if j % 2 == 0: M.add(b, M.kick(), 0.26)
                else: M.add(b, M.clap(), 0.1)
                M.add(b, M.bass(root - 12 + (7 if j % 2 else 0), beat * .45), 0.14)
                M.add(b + beat / 2, M.uke([m - 12 for m in maj], 0.25), 0.08); M.add(b + beat / 2, M.shaker(), 0.05)
            if i >= 1:
                for j, st in enumerate(tune): M.add(s + j * beat / 2, vib(M, root + st + 12, beat * .5), 0.08)
            if i % 2: M.add(s + 3.5 * beat, M.glock(root + 28, 0.7), 0.07)
    elif name == "toy-box-march":
        beat, bar, nb = B(124, total); roots = [0, 5, 7, 0]; tune = [12, 16, 19, 16, 12, 14, 16, 12]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            for j in range(4):
                b = s + j * beat
                M.add(b, M.bass(root - 12 + (7 if j % 2 else 0), beat * .35), 0.17)
                if j % 2: M.add(b, stab(M, [root, root + 4, root + 7], 0.12, 22), 0.12); M.add(b, M.snare(0.08, 280), 0.05)
                else: M.add(b, M.kick(0.25), 0.22)
            for j, st in enumerate(tune): M.add(s + j * beat / 2, toy(M, root + st + 12, 0.3), 0.12)
            if i % 4 == 3:
                for k in range(8): M.add(s + 3 * beat + k * beat / 8, M.snare(0.06, 260), 0.03 + 0.012 * k)
            if i % 2: M.add(s + 2 * beat, M.glock(root + 31, 0.7), 0.07)
    elif name == "rainy-day-skip":
        e = 0.2; bar = 6 * e; nb = int(total / bar) + 2; roots = [0, 9, 5, 7]; arp = [0, 4, 7, 12, 7, 4]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.04)
            for j in range(6):
                M.add(s + j * e, M.marimba(root + arp[j] + 12, 0.35), 0.1)
                if j in (1, 2, 4, 5): M.add(s + j * e, M.hat(0.03), 0.05)
            M.add(s, M.bass(root - 12, e * 2.5), 0.14); M.add(s + 3 * e, M.bass(root - 5, e * 2.5), 0.1)
            if i: M.add(s, M.kick(0.3, 46, 60), 0.18)
            if i % 2: M.add(s + 3 * e, M.glock(root + 28 + (i % 3) * 2, 0.9), 0.08)
    elif name == "jelly-bean-ska":
        beat, bar, nb = B(148, total); roots = [0, 5, 7, 5]; riff = [12, 16, 19, 16]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            for j in range(4):
                b = s + j * beat
                M.add(b, M.bass(root - 12 + [0, 4, 7, 4][j], beat * .7), 0.16)
                M.add(b + beat / 2, stab(M, [root, root + 4, root + 7], 0.14, 20, True), 0.13)
                M.add(b, M.hat(0.03), 0.06)
                if j % 2 == 0: M.add(b, M.kick(0.25), 0.2)
                else: M.add(b, M.snare(0.1, 230), 0.09)
            if i >= 1:
                for j, st in enumerate(riff): M.add(s + j * beat, M.pluck(root + st + 12, 0.2, 14, True), 0.08)
            if i % 2: M.add(s + 3.5 * beat, M.glock(root + 31, 0.5), 0.07)
    elif name == "treasure-map":
        beat, bar, nb = B(108, total); chs = [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]]; mel = [12, 15, 19, 15, 14, 12, 10, 12]
        for i in range(nb):
            s = i * bar; ch = [r0 + c for c in chs[i % 4]]
            M.add(s, M.pad(ch, bar, 0.4), 0.04)
            for j in range(4):
                b = s + j * beat
                if j % 2 == 0: M.add(b, M.tom(70, 0.5, 6), 0.34)
                else: M.add(b, M.clap(), 0.11)
                M.add(b + beat / 2, stab(M, ch, 0.15, 16), 0.1)
                M.add(b, M.bass(ch[0] - 12, beat * .5), 0.14)
            for j, st in enumerate(mel): M.add(s + j * beat / 2, M.marimba(ch[0] + st, 0.3), 0.07)
            if i >= 2: M.add(s, vib(M, ch[0] + 24 + (i % 2) * 2, bar * .9, 5.5, 0.015, 0.2, False), 0.07)
    elif name == "robot-parade":
        beat, bar, nb = B(122, total); roots = [0, 5, 7, 3]; arp = [0, 7, 12, 7]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            for j in range(16):
                M.add(s + j * beat / 4, M.pluck(root + arp[j % 4] + 12 + (12 if (j // 4) % 2 and i % 2 else 0), 0.09, 30, True), 0.06)
            for j in range(8): M.add(s + j * beat / 2, M.bass(root - 12, beat * .22, 4), 0.1)
            for j in range(4):
                b = s + j * beat; M.add(b, M.kick(0.22), 0.22); M.add(b + beat / 2, M.hat(0.03), 0.07)
                if j % 2: M.add(b, M.snare(0.07, 300), 0.1)
            if i >= 1: M.add(s + 3 * beat, M.glock(root + 36, 0.4), 0.08); M.add(s + 3.5 * beat, M.glock(root + 43, 0.3), 0.06)
    elif name == "bossa-explorer":
        beat, bar, nb = B(96, total); prog = [("maj7", 0), ("m7", 2), ("d7", 7), ("maj7", 0)]; clave = [0, 3, 6, 10, 12]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            for j in (0, 3, 4, 7): ep_chord(M, s + j * beat / 2, ch, 0.7, 0.12)
            M.add(s, M.bass(ch[0] - 12, beat * 1.4, 1.4), 0.15); M.add(s + 2.5 * beat, M.bass(ch[0] - 5, beat * 1.2, 1.4), 0.12)
            M.add(s, M.kick(0.28, 46, 60), 0.2)
            for j in range(8): M.add(s + j * beat / 2, M.shaker(), 0.05)
            for c in clave:
                if (c * 0.5) < 4 and (i % 2 == 0 or True): M.add(s + (c % 8) * beat / 2, M.hat(0.025), 0.1)
            if i >= 1: M.add(s + beat, vib(M, ch[0] + 24 + [0, 2, 4, 7][i % 4], beat * 1.5), 0.08)
    elif name == "sunrise-acoustic":
        beat, bar, nb = B(104, total); roots = [0, 7, 9, 5]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; maj = [root - 12, root - 8, root - 5, root]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.03 + 0.004 * min(i, 8))
            for j in (0, 2, 3, 5, 6, 7): M.add(s + j * beat / 2, M.uke(maj, 0.3), 0.1 if j in (0, 3, 6) else 0.065)
            M.add(s, M.bass(root - 12, beat * 1.8, 1.5), 0.13)
            if i >= 1:
                for j in (0, 2): M.add(s + j * beat, M.kick(0.3, 46, 60), 0.16)
            if i >= 2:
                for j in (1, 3): M.add(s + j * beat, M.clap(), 0.08)
            top = 12 + min(i, 6)
            for j, st in enumerate([0, 4, 7, 4]): M.add(s + j * beat, vib(M, root + st + top, beat * .9), 0.07)
            if i % 2: M.add(s + 3.5 * beat, M.glock(root + 31, 0.8), 0.07)
    elif name == "lofi-study":
        beat, bar, nb = B(80, total); prog = [("maj7", 0), ("m7", 9), ("m7", 2), ("d7", 7)]; sw = 0.58
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            ep_chord(M, s, ch, bar * 0.48, 0.13, True); ep_chord(M, s + 2 * beat + (0.04 if i % 2 else 0), ch[::-1], bar * 0.45, 0.1, True)
            M.add(s, sub(M, ch[0] - 24, beat * 1.6), 0.17); M.add(s + 2.5 * beat, sub(M, ch[0] - 24 + 7, beat * 1), 0.12)
            M.add(s, M.kick(0.3, 46, 55), 0.22); M.add(s + 1.75 * beat, M.kick(0.25, 46, 55), 0.12); M.add(s + 2.5 * beat, M.kick(0.3, 46, 55), 0.18)
            for j in (1, 3): M.add(s + j * beat, lp(M.snare(0.2, 180), 6), 0.14)
            for j in range(8): M.add(s + (j // 2) * beat + (sw * beat if j % 2 else 0), lp(M.hat(0.04), 2), 0.07 if j % 2 else 0.1)
            crackle(M, s, bar)
            if i >= 2:
                for j, st in enumerate([12, 14, 7, 9][(i // 2) % 3:][:2]): M.add(s + (1 + j * 1.5) * beat, epiano(M, ch[0] + st + 12, 0.8), 0.08)
    elif name == "future-bass-lift":
        beat, bar, nb = B(150, total); prog = [("min", 9 - 12), ("maj", 5 - 12), ("maj", 0), ("maj", 7 - 12)]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off + 12, kind)
            sig = sum(M.saw(hz(m), M.tt(bar), 5, 0.02) for m in ch) / len(ch) * np.minimum(1, M.tt(bar) / 0.03) * np.minimum(1, (bar - M.tt(bar)) / 0.05)
            M.add(s, pump(lp(sig, 6), beat), 0.14)
            M.add(s, M.bass(ch[0] - 24, bar * .45, 1.6), 0.16)
            for j in range(4):
                b = s + j * beat
                if i: M.add(b, M.kick(0.3, 46, 70), 0.24 if j in (0, 2) else 0.0)
                if j == 2: M.add(b, M.snare(0.2, 200), 0.16); M.add(b, M.clap(), 0.1)
                for k in range(2): M.add(b + k * beat / 2, M.hat(0.03), 0.06)
            if i >= 2:
                for j in range(8): M.add(s + j * beat / 2, M.pluck(ch[(j * 2) % 3] + 24 + (12 if j % 4 == 3 else 0), 0.14, 20), 0.07)
            if i % 4 == 3: M.add(s + 2 * beat, M.riser(2 * beat), 0.07)
    elif name == "tropical-house":
        beat, bar, nb = B(110, total); prog = [("maj", 0), ("maj", 7), ("min", 9), ("maj", 5)]; hook = [12, 14, 16, 12, 14, 19, 16, 14]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 48, 70), 0.2)
                if j % 2: M.add(b, M.clap(), 0.09)
                M.add(b + beat / 2, pump(sub(M, ch[0] - 12, beat * .42), beat, 0.0), 0.15)
                M.add(b + beat / 2, stab(M, [m + 12 for m in ch], 0.2, 12), 0.1)
                for k in range(2): M.add(b + k * beat / 2 + beat / 4 * (k == 1) * 0, M.shaker(), 0.04)
            if i >= 1:
                for j, st in enumerate(hook): M.add(s + j * beat / 2 + (0.03 if j % 3 == 2 else 0), steel(M, ch[0] + st + 12, 0.45), 0.09)
            M.add(s, M.pad(ch, bar), 0.035)
    elif name == "indie-clap":
        beat, bar, nb = B(128, total); roots = [0, 5, 9, 7]; whistle = [12, 16, 19, 16]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; ch = [root, root + 4, root + 7]
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.28), 0.22 if j % 2 == 0 else 0.1)
                if j % 2: M.add(b, M.clap(), 0.13)
                for k in range(2): M.add(b + k * beat / 2, M.bass(root - 12, beat * .4), 0.12)
                M.add(b + beat / 2, M.shaker(), 0.07)
            for j in range(8): M.add(s + j * beat / 2, M.pluck(ch[j % 3] + 12 + (12 if j == 7 else 0), 0.18, 14), 0.08)
            if i >= 1:
                for j, st in enumerate(whistle): M.add(s + j * beat, vib(M, root + st + 12, beat * .85), 0.08)
            if i >= 3 and i % 2: M.add(s + 3.5 * beat, M.glock(root + 28, 0.6), 0.07)
    elif name == "chiptune-quest":
        beat, bar, nb = B(140, total); roots = [0, 5, 7, 5]; mel = [12, 16, 19, 24, 19, 16, 19, 12]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            for j in range(16): M.add(s + j * beat / 4, chip(M, root + [0, 4, 7, 12][j % 4] + 12, beat / 4, 0.25, 9), 0.05)
            for j in range(8): M.add(s + j * beat / 2, tri(M, root - 12 + (12 if j % 2 else 0), beat * .45), 0.2)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.18, 52, 90), 0.2 if j % 2 == 0 else 0.0)
                if j % 2: M.add(b, M.snare(0.07, 340), 0.1)
                M.add(b + beat / 2, M.hat(0.02), 0.05)
            if i >= 1:
                for j, st in enumerate(mel): M.add(s + j * beat / 2, chip(M, root + st + 12, beat * .48, 0.5, 4), 0.07)
    elif name == "folk-jig":
        e = 0.16; bar = 6 * e; nb = int(total / bar) + 2; roots = [0, 0, 5, 7]; tune = [0, 2, 4, 7, 4, 2, 0, 4, 7, 9, 7, 4]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.04)
            M.add(s, M.bass(root - 12, e * 2.4, 1.5), 0.16); M.add(s + 3 * e, M.bass(root - 5, e * 2.4, 1.5), 0.12)
            M.add(s, M.kick(0.3, 50, 80), 0.24); M.add(s + 3 * e, M.clap(), 0.1)
            for j in (1, 2, 4, 5): M.add(s + j * e, stab(M, [root, root + 4, root + 7], 0.1, 24), 0.07)
            for j in range(6): M.add(s + j * e, vib(M, root + 12 + tune[(j + 6 * (i % 2))], e * .92, 6.0, 0.006, 0.05), 0.09)
            if i >= 2: M.add(s, strings(M, [root + 12, root + 16, root + 19], bar), 0.045)
    elif name == "deep-focus-house":
        beat, bar, nb = B(122, total); prog = [("m9", 0), ("m9", -4), ("m9", -2), ("m9", -5)]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 48, 80), 0.26); M.add(b + beat / 2, M.hat(0.3, True), 0.05)
                if j % 2: M.add(b, M.clap(), 0.07)
                M.add(b + beat / 2, pump(sub(M, ch[0] - 12, beat * .44), beat, 0.0), 0.2)
            for t0 in (0.75, 1.5, 3.25): M.add(s + t0 * beat, stab(M, [m + 12 for m in ch], 0.28, 9), 0.1)
            if i >= 2: M.add(s, M.pad(ch, bar, 0.4), 0.045)
            if i >= 3: M.add(s + (i % 4) * beat * .5 + beat, M.glock(ch[0] + 36, 0.6), 0.05)
    elif name == "neo-soul-keys":
        beat, bar, nb = B(90, total); prog = [("m7", 2), ("d7", 7), ("maj7", 0), ("m7", 9)]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            for t0, d in ((0, 1.3), (1.5, 0.9), (2.75, 1.0)): ep_chord(M, s + t0 * beat + M.rng.uniform(0, 0.012), ch, d * beat, 0.14)
            M.add(s, M.bass(ch[0] - 12, beat * .8, 1.4), 0.16); M.add(s + 1.75 * beat, M.bass(ch[0] - 5, beat * .5, 1.4), 0.11); M.add(s + 3 * beat, M.bass(ch[0] - 12, beat * .8, 1.4), 0.12)
            M.add(s, M.kick(0.3, 46, 55), 0.2); M.add(s + 2.5 * beat, M.kick(0.28, 46, 55), 0.14)
            for j in (1, 3): M.add(s + j * beat + 0.012, lp(M.snare(0.18, 190), 4), 0.12)
            M.add(s + 1.75 * beat, M.snare(0.05, 230), 0.03)
            for j in range(8): M.add(s + j * beat / 2 + M.rng.uniform(-0.012, 0.012), lp(M.hat(0.04), 2), 0.07)
            if i >= 2: M.add(s + 1 * beat, vib(M, ch[0] + 24 + (i % 4) * 2, beat * 1.4, 5, 0.01, 0.2), 0.06)
    elif name == "minimal-tech":
        beat, bar, nb = B(126, total); motif = [0, 3, 7, 3, 10, 7, 3, 0]
        for i in range(nb):
            s = i * bar; root = r0 + [0, 0, -2, -4][i % 4]
            for j in range(4):
                b = s + j * beat
                if i >= 1 or j == 0: M.add(b, M.kick(0.25, 50, 70), 0.22)
                M.add(b + beat / 2, M.hat(0.02), 0.07)
                if i >= 2 and j % 2: M.add(b, M.pluck(root + 36, 0.04, 80, True), 0.1)
            for j in range(8): M.add(s + j * beat / 2, M.marimba(root + 12 + motif[j], 0.18), 0.09 if i >= 1 else 0.05)
            if i >= 2: M.add(s, M.bass(root - 12, beat * .9, 2.5), 0.15); M.add(s + 2 * beat, M.bass(root - 12, beat * .9, 2.5), 0.15)
            if i >= 4: M.add(s, M.pad([root, root + 3, root + 7, root + 10], bar, 0.3), 0.04)
            if i % 4 == 3: M.add(s + 2 * beat, M.riser(2 * beat), 0.05)
    elif name == "uk-garage-shuffle":
        beat, bar, nb = B(130, total); prog = [("m7", 0), ("m7", -4), ("maj7", -2), ("m7", -5)]; sw = 0.62
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            M.add(s, M.kick(0.28), 0.25); M.add(s + 2.5 * beat, M.kick(0.28), 0.22)
            for j in (1, 3): M.add(s + j * beat, M.snare(0.14, 210), 0.12); M.add(s + j * beat, M.clap(), 0.07)
            for j in range(8): M.add(s + (j // 2) * beat + (sw * beat if j % 2 else 0), M.hat(0.03), 0.08 if j % 2 else 0.05)
            for t0 in (0.75, 1.5, 3.25): M.add(s + t0 * beat, stab(M, [m + 12 for m in ch], 0.2, 14), 0.1)
            M.add(s, M.bass(ch[0] - 12, beat * .6, 2, 0.1), 0.17); M.add(s + 1.5 * beat, M.bass(ch[0] - 12, beat * .5, 2, 0.1), 0.13); M.add(s + 3.25 * beat, M.bass(ch[0] - 5, beat * .5, 2), 0.12)
            if i >= 2: M.add(s + 2 * beat, M.glock(ch[0] + 36 + (i % 3) * 2, 0.35), 0.07); M.add(s + 3.75 * beat, M.glock(ch[0] + 31, 0.3), 0.06)
    elif name == "documentary-strings":
        beat, bar, nb = B(100, total); roots = [0, 7, 9, 5]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; ch = [root, root + 4, root + 7]
            M.add(s, strings(M, ch + [root + 12], bar), 0.1)
            M.add(s, M.kick(0.35, 44, 50), 0.2); M.add(s + 2 * beat, M.kick(0.3, 44, 50), 0.12)
            if i >= 1:
                for j in range(8): M.add(s + j * beat / 2, M.pluck(ch[j % 3] + 12, 0.1, 30), 0.07 + (0.03 if j % 2 == 0 else 0))
            for j, st in enumerate([12, 16, 19, 24, 19, 16][(i % 2) * 0:][:4]): M.add(s + j * beat, M.marimba(root + st + 12, 0.7), 0.09)
            if i % 4 == 3 and i >= 3:
                for k in range(8): M.add(s + 2 * beat + k * beat / 4, M.tom(90 + k * 6, 0.35, 8), 0.08 + 0.015 * k)
            M.add(s, M.bass(root - 24, bar * .8, 1.2), 0.14)
    elif name == "alt-rock-drive":
        beat, bar, nb = B(136, total); roots = [0, 5, 7, 5]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4] - 12
            for j in range(8): M.add(s + j * beat / 2, power(M, root, beat * .4), 0.11 if j % 2 == 0 else 0.07)
            M.add(s, M.bass(root - 12, bar * .5, 3), 0.13)
            for j in range(8): M.add(s + j * beat / 2, M.bass(root - 12, beat * .35, 3), 0.1)
            M.add(s, M.kick(0.3, 50, 90), 0.26); M.add(s + 2 * beat, M.kick(0.3, 50, 90), 0.22); M.add(s + 2.5 * beat, M.kick(0.3, 50, 90), 0.16)
            for j in (1, 3): M.add(s + j * beat, M.snare(0.16, 200), 0.18)
            for j in range(8): M.add(s + j * beat / 2, M.hat(0.03), 0.06)
            if i % 4 == 0 and i: M.add(s, M.hat(0.3, True), 0.2)
            if i >= 2: M.add(s + 3 * beat, vib(M, root + 36 + [0, 4, 7, 4][i % 4], beat, 5.5, 0.012, 0.1), 0.05)
    elif name == "afrobeat-lab":
        beat, bar, nb = B(108, total); roots = [0, 9, 5, 7]; riff = [0, 3, 6, 8, 11, 14]; pent = [0, 2, 4, 7, 9, 12]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; q = beat / 4
            for k in (0, 6, 10): M.add(s + k * q, M.kick(0.25, 50, 70), 0.24)
            for k in (4, 12): M.add(s + k * q, M.clap(), 0.1); M.add(s + k * q, M.hat(0.04), 0.07)
            for k in range(16): M.add(s + k * q, M.hat(0.02), 0.06 if k % 2 else 0.04)
            for k in (0, 6, 10): M.add(s + k * q, M.bass(root - 12, beat * .5, 2), 0.16)
            if i >= 1:
                for n, k in enumerate(riff): M.add(s + k * q, M.marimba(root + 12 + pent[(n + i) % 6], 0.3), 0.1)
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.035)
            if i >= 2: M.add(s + 7 * q, M.glock(root + 28, 0.5), 0.06)
    elif name == "flamenco-pop":
        beat, bar, nb = B(100, total); chs = [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]]; run = [0, 1, 4, 5, 7, 5, 4, 1]
        for i in range(nb):
            s = i * bar; ch = [r0 + c for c in chs[i % 4]]
            M.add(s, M.uke([m - 12 for m in ch] + [ch[0]], 0.5), 0.14)
            for j in range(8): M.add(s + j * beat / 2, M.pluck(ch[j % 3] + 12, 0.14, 16), 0.07)
            M.add(s, M.kick(0.3), 0.2); M.add(s + 2 * beat, M.kick(0.28), 0.16)
            for j in (1, 3): M.add(s + j * beat, M.snare(0.1, 150), 0.14)
            for k in (2, 6, 10, 14): M.add(s + k * beat / 4, M.clap(), 0.07)
            M.add(s, M.bass(ch[0] - 12, beat * 1.2, 1.5), 0.15)
            if i >= 1:
                for j, st in enumerate(run): M.add(s + j * beat / 2, vib(M, ch[0] + 24 + st, beat * .45, 6, 0.012, 0.05), 0.07)
    elif name == "piano-pulse":
        beat, bar, nb = B(118, total); roots = [0, 7, 9, 5]
        for i in range(nb):
            s = i * bar; root = r0 + roots[i % 4]; up = min(i, 6) // 2 * 0
            pat = [0, 7, 12, 16, 12, 7, 4, 7]
            for j in range(16):
                M.add(s + j * beat / 4, M.glock(root + 12 + pat[j % 8] + (12 if j % 8 == 3 and i % 2 else 0), 0.5), 0.05)
                M.add(s + j * beat / 4, M.marimba(root + 12 + pat[j % 8], 0.4), 0.03)
            M.add(s, M.bass(root - 12, bar * .5, 1.3), 0.14)
            if i >= 1:
                for j in range(4): M.add(s + j * beat, M.kick(0.25, 48, 60), 0.18 if j % 2 == 0 else 0.1)
                for j in range(8): M.add(s + j * beat / 2, M.hat(0.02), 0.05)
            if i >= 2:
                for j in (1, 3): M.add(s + j * beat, M.clap(), 0.09)
            if i >= 3: M.add(s, strings(M, [root, root + 4, root + 7, root + 12], bar), 0.07)
            if i % 4 == 3:
                for k in range(8): M.add(s + 3 * beat + k * beat / 8, M.snare(0.05, 260), 0.025 + 0.01 * k)
    elif name == "disco-funk-lift":
        beat, bar, nb = B(116, total); prog = [("maj7", 0), ("m7", 9), ("maj7", 5), ("d7", 7)]
        for i in range(nb):
            s = i * bar; kind, off = prog[i % 4]; ch = tri_chord(r0 + off, kind)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.28, 48, 75), 0.24); M.add(b + beat / 2, M.hat(0.3, True), 0.06)
                if j % 2: M.add(b, M.clap(), 0.1)
            for j in range(8): M.add(s + j * beat / 2, M.bass(ch[0] - 12 + (12 if j % 2 else 0), beat * .4, 3), 0.14)
            for k in (2, 3, 6, 10, 11, 14): M.add(s + k * beat / 4, stab(M, [m + 12 for m in ch[1:]], 0.07, 40), 0.1)
            if i >= 2: M.add(s, strings(M, [m + 12 for m in ch[:3]], bar), 0.05)
            if i >= 3: M.add(s + 3 * beat, vib(M, ch[0] + 24 + [0, 4, 7, 11][i % 4], beat * .9, 5.5, 0.01, 0.1), 0.06)
    else:
        raise ValueError("unknown music style " + name)
