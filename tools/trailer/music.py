"""Trailer music library: different high-energy styles, synthesised (no licence issues, no files).

Rule (Diego, 2026-12-08): never the same music in every trailer. Each trailer gets a style that
matches what the simulation is about and has NEVER been used before (music-log.json),
unless Diego asks to repeat a specific one (pass style=...).

usage from a build script:
    import music
    music.render("sim-circuit-workshop", ["electric-house", "synthwave-drive"], total, starts, f"{W}/music.wav")
`prefer` is your ordered wish list (best match first); the first one not used recently wins.
"""
import json, os, wave, datetime, hashlib
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, "music-log.json")

# style -> what it suits (used when picking; keep this list honest and growing)
STYLES = {
    "breathing-tide": "breathing, lungs, heartbeat, the body from inside (96 bpm: swelling inhale/exhale pads, lub-dub kick, rising marimba bubbles)",
    "newsroom-march": "publishing, news, reports, big finishes (116 bpm: march snare, pizzicato walk, rising glockenspiel fanfare)",
    "print-shop": "design, layout, art, proofreading (120 bpm: printing-press thump and hiss, muted plucks, call-and-answer glockenspiel)",
    "typewriter-swing": "writing, documents, offices, words (108 bpm swing: typewriter clicks, carriage bell, walking bass, marimba)",
    "electro-pulse":    "general tech/science, the original 124 bpm loop",
    "electric-house":   "electricity, circuits, energy, power grids (126 bpm four-on-the-floor, pumping stabs)",
    "synthwave-drive":  "computers, coding, networks, retro tech, cities at night (112 bpm, gated snare, saw arps)",
    "space-arp":        "space, planets, orbits, physics, light (128 bpm, bright supersaw + pluck arps)",
    "cinematic-epic":   "big discoveries, history, Earth, oceans, volcanoes, 3D worlds (taiko drums + string stabs)",
    "jungle-adventure": "biology, animals, plants, habitats, nature (marimba ostinato, shakers, toms)",
    "funk-lab":         "chemistry, mixing, cooking, maths games, playful labs (105 bpm slap bass + clav)",
    "drum-and-bass":    "speed, races, forces, motion, vehicles, body systems in action (172 bpm breakbeat)",
    "kids-bounce":      "young children, primary, animals, cheerful adventures (118 bpm major key, glockenspiel tune, ukulele strums, claps)",
    "playful-pop":      "internet, search, digital skills, curious detective games (112 bpm bright major pop: soft claps, round bass, pluck arps, bell hook)",
    "sunny-groove":     "maths, measuring, everyday life, friendly games, sports day (100 bpm sunny reggae-pop: offbeat ukulele skank, round walking bass, marimba hook, shaker)",
    "cyber-pulse":      "cyber security, spies, digital defence (104 bpm, bright mysterious arps, soft kick, glock motif)",
    "hero-quest":       "missions, headquarters, rescue, teamwork (116 bpm heroic major, toms, claps, marimba and glock theme)",
    "lantern-drive":    "night streets, Japan, journeys, driving (112 bpm pentatonic koto plucks, flute tune, soft taiko)",
    "microscope-wonder": "cells, microscopes, biology up close, tiny worlds (108 bpm bright major, sparkling glock arps, marimba hook, soft kick and claps)",
    "random-walk-drift": "diffusion, particles, probability, change over time (100 bpm warm dorian, arpeggio that random-walks up and down the scale, soft pad, light kick and shaker)",
    "two-worlds-split": "classification, two groups, compare and contrast, sorting (116 bpm mixolydian call-and-response: plucks answer marimba, bouncy bass, claps)",
    "ladder-climb":     "levels, stages, zooming in and out, building up step by step (112 bpm bright major, a six-note scale climbs rung by rung under a marimba hook, soft kick, claps)",
    "moonlit-trail":    "night forest, animals, tracking, gentle adventure for young children (104 bpm soft major pentatonic: glock stars, marimba footsteps, ukulele, light claps)",
    "deep-blue-drift": "oceans, sonar, whales, dolphins, marine life (84 bpm: slow whale-song pad, sonar-ping glock echoes, rolling marimba waves, soft kick)",
    "orbit-waltz":      "planets, orbits, gravity, ellipses, the solar system (90 bpm waltz in 3/4: soft timpani on beat one, circling harp arpeggios, glock stars, warm pad)",
    "garden-bloom":     "flowers, pollination, growth, gardens (98 bpm warm major: rising harp-like plucks, glock petals, soft kick and shaker)",
    "bee-post":         "pollination, bees, delivery, nature missions (116 bpm buzzy bright: ukulele off-beats, hopping marimba delivery motif, glock replies, claps)",
    "workshop-tinker":  "building, engineering, design and test, workshops for young children (112 bpm bouncy major: stacking marimba steps, tick-tock hats, ukulele chops, glock sparkle)",
    "stargazing":       "night-sky stargazing, astronomy, calm wonder (66 bpm, no drums: wide airy pads, slow bell constellations that twinkle at random-feeling heights, deep sub-bass breathing)",
    "eclipse-hush":     "eclipses, shadows, the Moon, awe and wonder, astronomy events (92 bpm: low pad that swells like a corona, soft timpani heartbeat, marimba arc, glock shimmer in the second half)",
    "trap-hype":        "competitions, sport, health, challenges, teenagers (140 half-time, 808 glides, hat rolls)",
}

import music_more, music_gen
STYLES.update(music_more.DESC); STYLES.update(music_gen.DESC)

hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def _log():
    try: return json.load(open(LOG, encoding="utf-8"))
    except Exception: return []


def pick(sim, prefer):
    """Every new video gets music never used before (Diego, 2026-12-08). Reuse only when Diego asks:
    then pass style="<name>" to render(). Rebuilding the same sim keeps its own style."""
    log = _log()
    for e in log:
        if e["sim"] == sim: return e["style"]
    used = {e["style"] for e in log}
    # New trailers use the modern electro styles first (Diego, 2026-12-23: "use this for the new trailers"):
    # prefer-list matches inside music_gen, then every other music_gen style, then the rest.
    order = [s for s in prefer if s in music_gen.DESC] + list(music_gen.DESC) + list(prefer) + list(STYLES)
    for s in order:
        if s in STYLES and s not in used: return s
    raise SystemExit("music.py: every style has been used. Add a NEW style to STYLES/_style() for this video "
                     "(never repeat one unless Diego asks for that specific music).")


def _remember(sim, style):
    log = [e for e in _log() if e["sim"] != sim]
    log.append({"sim": sim, "style": style, "date": datetime.date.today().isoformat()})
    tmp = f"{LOG}.{os.getpid()}"  # trailers can be built side by side: never leave the log half written
    with open(tmp, "w", encoding="utf-8") as f: json.dump(log, f, indent=1)
    os.replace(tmp, LOG)


class Mix:
    def __init__(self, total, seed):
        self.n = int(SR * (total + 0.5)); self.buf = np.zeros(self.n); self.rng = np.random.default_rng(seed)
    def add(self, t0, sig, g=1.0):
        a = int(t0 * SR)
        if a >= self.n or a < 0: return
        e = min(self.n, a + len(sig)); self.buf[a:e] += g * sig[:e - a]
    # --- instruments ---
    def tt(self, d): return np.arange(int(d * SR)) / SR
    def kick(self, d=0.35, f0=48, punch=110):
        t = self.tt(d); return np.exp(-t * 14) * np.sin(2 * np.pi * (f0 + punch * np.exp(-t * 35)) * t)
    def snare(self, d=0.2, tone=190):
        t = self.tt(d); return np.exp(-t * 20) * (0.8 * self.rng.standard_normal(len(t)) + 0.4 * np.sin(2 * np.pi * tone * t))
    def clap(self):
        t = self.tt(0.25); env = sum(np.exp(-np.clip(t - o, 0, None) * 60) * (t >= o) for o in (0, 0.012, 0.024)) + 0.5 * np.exp(-t * 12)
        return env * self.rng.standard_normal(len(t))
    def hat(self, d=0.045, open_=False):
        t = self.tt(0.3 if open_ else d); n = self.rng.standard_normal(len(t)); n = n - np.convolve(n, np.ones(3) / 3, "same")
        return np.exp(-t * (14 if open_ else 90)) * n
    def shaker(self):
        t = self.tt(0.09); return np.sin(np.pi * t / 0.09) ** 2 * self.rng.standard_normal(len(t))
    def tom(self, f=110, d=0.6, decay=5):
        t = self.tt(d); return np.exp(-t * decay) * np.sin(2 * np.pi * (f + f * 0.6 * np.exp(-t * 20)) * t)
    def taiko(self, f=62):
        t = self.tt(1.2); return np.exp(-t * 4) * np.tanh(2 * np.sin(2 * np.pi * (f + 40 * np.exp(-t * 25)) * t)) + 0.3 * np.exp(-t * 30) * self.rng.standard_normal(len(t))
    def saw(self, f, t, voices=3, det=0.012):
        return sum(2 * ((f * (1 + det * (v - (voices - 1) / 2)) * t + v * 0.37) % 1) - 1 for v in range(voices)) / voices
    def pluck(self, m, d=0.18, bright=22, sq=False):
        t = self.tt(d); w = np.sign(np.sin(2 * np.pi * hz(m) * t)) if sq else self.saw(hz(m), t, 2)
        return np.exp(-t * bright) * w
    def marimba(self, m, d=0.35):
        t = self.tt(d); f = hz(m); return np.exp(-t * 11) * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 30))
    def bass(self, m, d, grit=3, glide=0):
        t = self.tt(d); f = hz(m) * (1 + glide * np.exp(-t * 8)); ph = 2 * np.pi * np.cumsum(f) / SR
        return np.minimum(1, t / 0.005) * np.exp(-t * (1.5 / d)) * np.tanh(grit * np.sin(ph))
    def reese(self, m, d):
        t = self.tt(d); f = hz(m); return np.minimum(1, t / 0.02) * np.tanh(2 * (self.saw(f, t, 2, 0.02))) * np.minimum(1, (d - t) / 0.03)
    def pad(self, ch, d, bright=1.0):
        t = self.tt(d); env = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.1)
        return env * sum(self.saw(hz(m), t, 3, 0.008) * 0.5 * bright + np.sin(2 * np.pi * hz(m) * t) for m in ch) / len(ch)
    def glock(self, m, d=0.6):
        t = self.tt(d); f = hz(m); return np.exp(-t * 6) * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 18))
    def uke(self, ch, d=0.3):
        out = np.zeros(int(d * SR) + 2000)
        for k, m in enumerate(ch):
            t = self.tt(d); f = hz(m); w = np.exp(-t * 9) * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t))
            a = int(k * 0.012 * SR); out[a:a + len(w)] += w
        return out / len(ch)
    def riser(self, d=1.5):
        t = self.tt(d); n = self.rng.standard_normal(len(t)); n = np.convolve(n, np.ones(4) / 4, "same")
        return (t / d) ** 2 * n


def _prog(key, minor=True):
    r = key
    return ([[r, r + 3, r + 7, r + 10], [r - 4, r, r + 3, r + 7], [r - 2, r + 2, r + 5, r + 9], [r - 5, r - 1, r + 2, r + 5]]
            if minor else [[r, r + 4, r + 7, r + 11], [r + 5, r + 9, r + 12, r + 16], [r - 3, r, r + 4, r + 7], [r + 7, r + 11, r + 14, r + 17]])


def _style(name, M, total, key):
    bars = lambda bpm: (60 / bpm, 240 / bpm, int(total / (240 / bpm)) + 2)
    if name == "breathing-tide":
        beat, bar, nb = bars(96); chords = [0, 5, 2, 7]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 7, root + 12], bar / 2), 0.07)
            M.add(s + bar / 2, M.pad([root + 4, root + 11, root + 16], bar / 2), 0.05)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(), 0.28); M.add(b + beat * .3, M.kick(), 0.14)
                M.add(b, M.bass(root - 12, beat * .6), 0.13)
                M.add(b + beat / 2, M.shaker(), 0.08)
                if j % 2: M.add(b, M.clap(), 0.06)
            for j, st in enumerate([0, 4, 7, 12, 16, 19, 16, 12]):
                M.add(s + j * beat / 2, M.marimba(root + st + 12, 0.35), 0.07)
            if i % 2: M.add(s + 3 * beat, M.glock(root + 31, 0.9), 0.07)
    elif name == "newsroom-march":
        beat, bar, nb = bars(116); chords = [0, 7, 5, 7]; fan = [12, 16, 19, 24]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.045)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(), 0.3 if j % 2 == 0 else 0.12)
                for k in (0, .5, .75): M.add(b + k * beat, M.snare(0.09, 260), 0.07 if j % 2 and k == 0 else 0.025)
                M.add(b, M.bass(root - 12 + (7 if j % 2 else 0), beat * .4), 0.15)
                M.add(b + beat / 2, M.pluck(root + [4, 7, 12, 7][j], 0.2, 14), 0.09)
            for j, st in enumerate(fan): M.add(s + (2 + j * .5) * beat, M.glock(root + st + 12, 0.6), 0.05 + 0.01 * j)
            M.add(s + beat, M.marimba(root + 16 + (i % 3) * 2, 0.4), 0.09)
    elif name == "print-shop":
        beat, bar, nb = bars(120); chords = [0, 5, 9, 7]; riff = [12, 19, 16, 19, 24, 19, 16, 14]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.04)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(), 0.3)
                if j % 2: M.add(b, M.snare(0.14, 240), 0.08)
                M.add(b + beat / 2, M.hat(0.12, True), 0.035); M.add(b + beat * 3 / 4, M.shaker(), 0.07)
                M.add(b, M.bass(root - 12, beat * .4), 0.15); M.add(b + beat / 2, M.bass(root, beat * .35), 0.1)
            for j, st in enumerate(riff):
                M.add(s + j * beat / 2, M.pluck(root + st, 0.16, 20, j % 4 == 0), 0.07)
            if i % 2: M.add(s + 2 * beat, M.glock(root + 28, 0.8), 0.08); M.add(s + 3 * beat, M.glock(root + 24, 0.8), 0.08)
    elif name == "typewriter-swing":
        beat, bar, nb = bars(108); chords = [0, 9, 2, 7]; walk = [0, 4, 7, 9]; tune = [12, 16, 19, 16, 21, 19]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.04)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(), 0.26 if j % 2 == 0 else 0.1)
                M.add(b, M.bass(root - 12 + walk[j], beat * .7), 0.15)
                for o in (0, 0.66): M.add(b + o * beat, M.hat(0.02), 0.16 if o == 0 else 0.1)
                if j % 2: M.add(b, M.clap(), 0.09)
            for j, step in enumerate(tune):
                M.add(s + (j * 0.66) * beat, M.marimba(root + step, 0.3), 0.1)
            M.add(s + 3.66 * beat, M.glock(key + 43, 0.9), 0.08)
    elif name == "workshop-tinker":
        beat, bar, nb = bars(112); steps = [0, 4, 7, 12, 7, 4]; chords = [0, 5, 7, 5]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.04)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(), 0.3 if j % 2 == 0 else 0.0)
                M.add(b + beat / 2, M.hat(), 0.05); M.add(b + beat / 4, M.hat(), 0.025)
                M.add(b, M.bass(root - 12 + (7 if j == 3 else 0), beat * .45), 0.15)
                if j % 2: M.add(b, M.clap(), 0.1)
                M.add(b + beat / 2, M.uke([root + 12, root + 16, root + 19]), 0.07)
            for j in range(6):   # a little stack of steps climbs each bar, like blocks going up
                M.add(s + j * beat * 2 / 3, M.marimba(key + 24 + steps[j] + (i % 4) * 2, 0.3), 0.09)
            M.add(s + 3.5 * beat, M.glock(key + 36 + steps[(i * 2) % 6], 0.7), 0.06)
    elif name == "moonlit-trail":
        beat, bar, nb = bars(104); penta = [0, 2, 4, 7, 9, 12, 14]; chords = [0, 9, 5, 7]
        for i in range(nb):
            s = i * bar; root = key + 12 + chords[i % 4]
            M.add(s, M.pad([root, root + 4, root + 7], bar), 0.05)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.bass(root - 12, beat * 0.8), 0.14 if j % 2 == 0 else 0.08)
                M.add(b + beat / 2, M.uke([root + 12, root + 16, root + 19]), 0.06)
                if j % 2 and i: M.add(b, M.clap(), 0.07)
            for j in range(8):
                M.add(s + j * beat / 2, M.marimba(key + 24 + penta[(j * 3 + i * 2) % 7], 0.3), 0.07)
            M.add(s + 1.5 * beat, M.glock(key + 36 + penta[(i * 2) % 7], 0.9), 0.07)
            M.add(s + 3 * beat, M.glock(key + 36 + penta[(i * 2 + 3) % 7], 0.9), 0.05)
    elif name == "electro-pulse":
        beat, bar, nb = bars(124); P = _prog(key)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad(ch, bar), 0.05)
            for j in range(8): M.add(s + j * beat / 2, M.bass(ch[0] - 12, 0.2), 0.16)
            for j in range(16): M.add(s + j * beat / 4, M.pluck(ch[[0, 1, 2, 3, 2, 1, 3, 2][j % 8]] + 12, 0.12, sq=True), 0.04)
            for j in range(4):
                M.add(s + j * beat, M.kick(), 0.5)
                if j % 2: M.add(s + j * beat, M.snare(), 0.18)
                for h in (0, .5): M.add(s + (j + h) * beat, M.hat(), 0.05)
    elif name == "electric-house":
        beat, bar, nb = bars(126); P = _prog(key)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            for j in range(4):
                b = s + j * beat; M.add(b, M.kick(0.3, 50, 120), 0.6)
                M.add(b + beat / 2, M.bass(ch[0] - 12, beat / 2 * 0.9, 4), 0.22)   # offbeat bass
                M.add(b + beat / 2, M.hat(open_=True), 0.07)
                M.add(b + beat / 2, M.pad(ch, beat * 0.4, 1.4), 0.09)                # pumping stab
                if j % 2: M.add(b, M.clap(), 0.16)
                for q in (0.25, 0.75): M.add(b + q * beat, M.hat(), 0.035)
            if i % 2: [M.add(s + k * beat / 4, M.pluck(ch[k % 4] + 24, 0.1, 30), 0.035) for k in (2, 3, 6, 10, 11, 14)]
    elif name == "synthwave-drive":
        beat, bar, nb = bars(112); P = _prog(key)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad(ch, bar, 0.8), 0.07)
            for j in range(8): M.add(s + j * beat / 2, M.bass(ch[0] - 12, beat / 2 * 0.95, 2), 0.17)
            for j in range(16): M.add(s + j * beat / 4, M.pluck(ch[j % 3 + (j // 8)] + 12, 0.16, 14), 0.045)
            for j in range(4):
                M.add(s + j * beat, M.kick(0.4, 45, 90), 0.5)
                if j % 2: M.add(s + j * beat, M.snare(0.35, 180), 0.24)   # big gated snare
                M.add(s + (j + .5) * beat, M.hat(), 0.04)
    elif name == "space-arp":
        beat, bar, nb = bars(128); P = _prog(key, minor=False)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad([m + 12 for m in ch], bar, 1.6), 0.06)
            for j in range(16): M.add(s + j * beat / 4, M.pluck(ch[[0, 2, 1, 3][j % 4]] + 12 + 12 * (j % 8 > 5), 0.14, 18), 0.05)
            for j in range(4):
                M.add(s + j * beat, M.kick(), 0.5); M.add(s + j * beat, M.bass(ch[0] - 24, beat * 0.9, 1.5), 0.15)
                if j % 2: M.add(s + j * beat, M.clap(), 0.13)
                for h in (0.5,): M.add(s + (j + h) * beat, M.hat(open_=True), 0.05)
            if i % 4 == 3: M.add(s + bar - 1.4, M.riser(1.4), 0.08)
    elif name == "cinematic-epic":
        beat, bar, nb = bars(96); P = [[key, key + 3, key + 7], [key - 4, key, key + 3], [key - 2, key + 2, key + 5], [key - 5, key - 1, key + 2]]
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad([m - 12 for m in ch] + ch, bar, 1.2), 0.09)
            for j in range(8):                          # driving string ostinato
                M.add(s + j * beat / 2, M.pluck(ch[0] + (12 if j % 4 == 3 else 0), 0.22, 9), 0.06)
            for t0, g in ((0, .6), (1.5, .4), (2, .55), (3, .35), (3.5, .45)):
                M.add(s + t0 * beat, M.taiko(58), g * 0.6)
            M.add(s + 3.75 * beat, M.tom(140, 0.4), 0.2)
            if i % 2: M.add(s + 2 * beat, M.snare(0.5, 150), 0.2)
            if i % 4 == 3: M.add(s + bar - 1.8, M.riser(1.8), 0.1)
    elif name == "jungle-adventure":
        beat, bar, nb = bars(120); P = _prog(key, minor=False)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad(ch, bar, 0.3), 0.05)
            pat = [0, 2, 1, 3, 2, 1, 0, 2]
            for j in range(8): M.add(s + j * beat / 2, M.marimba(ch[pat[j]] + 12), 0.13)
            for j in range(16): M.add(s + j * beat / 4, M.shaker(), 0.05 if j % 2 else 0.08)
            for t0, f in ((0, 90), (1, 120), (1.75, 150), (2.5, 90), (3, 120), (3.5, 150)): M.add(s + t0 * beat, M.tom(f, 0.4, 8), 0.22)
            for j in range(4):
                M.add(s + j * beat, M.kick(0.3, 55, 80), 0.45)
                M.add(s + j * beat + beat / 2, M.bass(ch[0] - 12, beat * 0.4, 1.5), 0.15)
    elif name == "funk-lab":
        beat, bar, nb = bars(105); P = [[key, key + 4, key + 7, key + 10], [key + 5, key + 9, key + 12, key + 15]]
        bl = [(0, 0, .2), (.75, 12, .1), (1.5, 0, .15), (2, 7, .15), (2.5, 10, .1), (3, 12, .12), (3.5, 7, .1)]
        for i in range(nb):
            ch = P[(i // 2) % 2]; s = i * bar
            for t0, iv, d in bl: M.add(s + t0 * beat, M.bass(ch[0] - 12 + iv, d, 5), 0.22)
            for t0 in (0.5, 1.25, 2.5, 3.25, 3.75): M.add(s + t0 * beat, M.pad([m + 12 for m in ch], 0.09, 2), 0.1)   # clav stabs
            for t0 in (0, 1.75, 2.5): M.add(s + t0 * beat, M.kick(0.3), 0.5)
            for t0 in (1, 3): M.add(s + t0 * beat, M.snare(0.22, 220), 0.25)
            for j in range(16): M.add(s + j * beat / 4, M.hat(open_=(j == 14)), 0.05 if j % 2 else 0.07)
    elif name == "drum-and-bass":
        beat, bar, nb = bars(172); P = _prog(key)
        for i in range(nb):
            ch = P[(i // 2) % 4]; s = i * bar
            if i % 2 == 0: M.add(s, M.reese(ch[0] - 24, bar * 2), 0.16); M.add(s, M.pad(ch, bar * 2, 0.6), 0.05)
            for t0 in (0, 2.5): M.add(s + t0 * beat, M.kick(0.3, 50, 130), 0.55)
            for t0 in (1, 3): M.add(s + t0 * beat, M.snare(0.22, 200), 0.32)
            for t0 in (1.75, 3.75): M.add(s + t0 * beat, M.snare(0.1, 200), 0.1)   # ghost notes
            for j in range(8): M.add(s + j * beat / 2, M.hat(), 0.05 + 0.03 * (j % 2))
            if i % 2: [M.add(s + k * beat / 2, M.pluck(ch[k % 4] + 24, 0.1, 25), 0.035) for k in (0, 3, 6)]
    elif name == "trap-hype":
        beat, bar, nb = bars(140); P = _prog(key)
        for i in range(nb):
            ch = P[(i // 2) % 4]; s = i * bar
            M.add(s, M.pad([m + 12 for m in ch], bar, 0.5), 0.05)
            for t0, d in ((0, 1.2), (1.5, 0.6), (2.75, 1.0)): M.add(s + t0 * beat, M.bass(ch[0] - 12, d, 1.3, glide=0.5 if t0 else 0), 0.3)
            for t0 in (0, 1.5, 2.75): M.add(s + t0 * beat, M.kick(0.25, 55, 100), 0.45)
            M.add(s + 2 * beat, M.clap(), 0.25)
            for j in range(8): M.add(s + j * beat / 2, M.hat(), 0.05)
            if i % 2: [M.add(s + 3 * beat + k * beat / 8, M.hat(), 0.04) for k in range(8)]   # hat roll
            for j, iv in enumerate([0, 3, 7, 10, 7, 3]): M.add(s + (j * 0.5 + 0.25) * beat, M.pluck(ch[0] + 12 + iv, 0.15, 16, sq=True), 0.03)
    elif name == "kids-bounce":
        beat, bar, nb = bars(118); r = key + 12
        P = [[r, r + 4, r + 7, r + 12], [r + 5, r + 9, r + 12, r + 17], [r + 7, r + 11, r + 14, r + 19], [r, r + 4, r + 7, r + 12]]
        tune = [(0, 12), (.5, 16), (1, 19), (1.5, 16), (2, 21), (3, 19), (4, 17), (4.5, 16), (5, 14), (5.5, 12), (6, 14), (6.5, 16), (7, 12)]
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.25, 60, 70), 0.35 if j % 2 == 0 else 0.2)
                if j % 2: M.add(b, M.clap(), 0.16)
                M.add(b, M.bass(ch[0] - 24 + (7 if j == 2 else 0), beat * 0.45, 1.2), 0.2)
                for h in (0, .5): M.add(b + h * beat, M.uke(ch, 0.28), 0.1 if h == 0 else 0.07)
                M.add(b + .5 * beat, M.shaker(), 0.04)
            if i >= 2:
                for t0, n in tune:
                    if (i % 2) == (t0 >= 4): M.add(s + (t0 % 4) * beat, M.glock(key + 24 + n), 0.1)
            if i % 8 == 7: M.add(s + bar - 1.2, M.riser(1.2), 0.05)
    elif name == "playful-pop":
        beat, bar, nb = bars(112); r = key + 12
        P = [[r, r + 4, r + 7, r + 11], [r + 9, r + 12, r + 16, r + 19], [r + 5, r + 9, r + 12, r + 16], [r + 7, r + 11, r + 14, r + 17]]
        hook = [(0, 0), (.5, 4), (1, 7), (1.5, 4), (2, 9), (3, 7)]
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad(ch, bar, 0.35), 0.05)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.25, 55, 70), 0.34)
                if j % 2: M.add(b, M.clap(), 0.12)
                M.add(b + beat / 2, M.bass(ch[0] - 24, beat * 0.4, 1.1), 0.17)
                M.add(b, M.hat(), 0.04); M.add(b + beat / 2, M.hat(), 0.05)
            for j in range(8): M.add(s + j * beat / 2, M.pluck(ch[[0, 1, 2, 3, 2, 1, 2, 3][j]] + 12, 0.16, 16), 0.05)
            if i >= 2 and i % 2 == 0:
                for t0, iv in hook: M.add(s + t0 * beat, M.glock(ch[0] + 24 + iv), 0.09)
    elif name == "sunny-groove":
        beat, bar, nb = bars(100); r = key + 12
        P = [[r, r + 4, r + 7], [r + 9, r + 12, r + 16], [r + 5, r + 9, r + 12], [r + 7, r + 11, r + 14]]
        ta = [(0, 0), (.5, 2), (1, 4), (2, 7), (2.5, 4), (3, 2)]; tb = [(0, 4), (.5, 7), (1, 9), (2, 7), (3, 4), (3.5, 2)]
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad(ch, bar, 0.25), 0.04)
            for j in range(4):
                b = s + j * beat
                if j % 2 == 0: M.add(b, M.kick(0.28, 52, 60), 0.3)
                M.add(b + beat / 2, M.uke(ch, 0.22), 0.12)                    # offbeat skank
                M.add(b, M.hat(), 0.035); M.add(b + beat / 2, M.hat(), 0.045)
                for q in (0.25, 0.75): M.add(b + q * beat, M.shaker(), 0.04)
            M.add(s + 2 * beat, M.snare(0.12, 300), 0.1)
            for t0, n in ((0, 0), (1.5, 7), (2.5, 12), (3.5, 7)): M.add(s + t0 * beat, M.bass(ch[0] - 24 + n, beat * 0.45, 1.1), 0.2)
            if i >= 1:
                for t0, iv in (ta if i % 2 else tb): M.add(s + t0 * beat, M.marimba(ch[0] + 24 + iv, 0.4), 0.11)
            if i % 8 == 7: M.add(s + bar - 1.2, M.riser(1.2), 0.05)
    elif name == "cyber-pulse":
        beat, bar, nb = bars(104); P = _prog(key)
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad([x + 12 for x in ch], bar, 0.5), 0.06)
            for j in range(16): M.add(s + j * beat / 4, M.pluck(ch[[0, 1, 2, 1, 3, 2, 1, 2][j % 8]] + 12, 0.14, 20), 0.045 if j % 4 else 0.065)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 48, 80), 0.36)
                M.add(b + beat / 2, M.bass(ch[0] - 12, beat * 0.42, 1.4), 0.18)
                M.add(b + beat / 2, M.hat(), 0.04)
                if j % 2: M.add(b, M.clap(), 0.1)
            if i >= 1 and i % 2:
                for t0, iv in ((0, 12), (1.5, 15), (2.5, 19), (3, 14)): M.add(s + t0 * beat, M.glock(ch[0] + 12 + iv, 0.8), 0.08)
            if i % 8 == 7: M.add(s + bar - 1.3, M.riser(1.3), 0.05)
    elif name == "hero-quest":
        beat, bar, nb = bars(116); r = key + 12
        P = [[r, r + 4, r + 7], [r + 7, r + 11, r + 14], [r + 9, r + 12, r + 16], [r + 5, r + 9, r + 12]]
        theme = [(0, 0), (.75, 0), (1, 7), (2, 4), (2.5, 7), (3, 12)]
        for i in range(nb):
            ch = P[i % 4]; s = i * bar
            M.add(s, M.pad([x - 12 for x in ch] + ch, bar, 0.6), 0.06)
            for j in range(8): M.add(s + j * beat / 2, M.marimba(ch[[0, 2, 1, 2][j % 4]] + 12, 0.25), 0.07)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 52, 80), 0.4); M.add(b, M.bass(ch[0] - 24, beat * 0.8, 1.2), 0.16)
                if j % 2: M.add(b, M.clap(), 0.13)
                M.add(b + beat / 2, M.shaker(), 0.05)
            for t0, f in ((3.25, 130), (3.5, 110), (3.75, 90)): M.add(s + t0 * beat, M.tom(f, 0.35, 9), 0.16)
            if i >= 1:
                for t0, iv in theme: M.add(s + t0 * beat, M.glock(ch[0] + 12 + iv, 0.5), 0.09)
    elif name == "lantern-drive":
        beat, bar, nb = bars(112); r = key + 12; scale = [0, 2, 4, 7, 9, 12, 14, 16]   # major pentatonic
        roots = [0, -3, 5, 7]
        koto = [0, 2, 4, 3, 5, 4, 2, 3]
        tune = [[(0, 5), (1.5, 4), (2, 3)], [(0, 4), (1, 5), (2.5, 6)], [(0, 7), (1.5, 5), (3, 4)], [(0, 3), (1, 4), (2, 5)]]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root], bar, 0.5), 0.06)
            for j in range(8): M.add(s + j * beat / 2, M.pluck(r + scale[koto[(j + i) % 8]], 0.28, 12), 0.08)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 52, 70), 0.34); M.add(b, M.bass(root - 24, beat * 0.8, 1.2), 0.15)
                M.add(b + beat / 2, M.shaker(), 0.06)
                if j % 2: M.add(b, M.clap(), 0.08)
            for t0, g in ((0, .3), (2.5, .2), (3, .25)): M.add(s + t0 * beat, M.taiko(70), g * 0.6)
            if i >= 1:
                for t0, n in tune[i % 4]: M.add(s + t0 * beat, M.glock(r + scale[n], 0.7), 0.08)
    elif name == "microscope-wonder":
        beat, bar, nb = bars(108); r = key + 12; scale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16]   # major
        roots = [0, 5, -3, 7]
        arp = [0, 2, 4, 7, 9, 7, 4, 2]
        hook = [[(0, 7), (1, 8), (2, 9), (3, 8)], [(0, 7), (1.5, 6), (2, 4), (3.5, 5)], [(0, 9), (1, 8), (2, 7), (3, 5)], [(0, 4), (1.5, 5), (2.5, 7), (3.5, 8)]]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4], bar, 0.4), 0.06)
            for j in range(8): M.add(s + j * beat / 2, M.glock(root + 12 + scale[arp[(j + i) % 8]], 0.35), 0.05)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 50, 70), 0.34); M.add(b, M.bass(root - 24, beat * 0.8, 1.2), 0.15)
                if j % 2: M.add(b, M.clap(), 0.1)
                M.add(b + beat / 2, M.shaker(), 0.05)
            if i >= 1:
                for t0, n in hook[i % 4]: M.add(s + t0 * beat, M.marimba(r + scale[n], 0.4), 0.11)
    elif name == "random-walk-drift":
        beat, bar, nb = bars(100); r = key + 12; scale = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17]   # dorian
        roots = [0, 3, -2, 5]; pos = 4
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 3], bar, 0.4), 0.065)
            for j in range(8):
                pos = int(min(len(scale) - 1, max(0, pos + M.rng.choice([-2, -1, 1, 2]))))   # the notes wander at random, like the particles
                M.add(s + j * beat / 2, M.marimba(root + scale[pos], 0.4), 0.075)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 50, 70), 0.3); M.add(b, M.bass(root - 24, beat * 0.85, 1.2), 0.14)
                M.add(b + beat / 2, M.shaker(), 0.05)
                if j % 2: M.add(b, M.clap(), 0.07)
            if i >= 1:
                for t0, n in ((0, 7), (2, 9), (3, 8)): M.add(s + t0 * beat, M.glock(r + scale[n % len(scale)], 0.7), 0.07)
    elif name == "two-worlds-split":
        beat, bar, nb = bars(116); r = key + 12; scale = [0, 2, 4, 5, 7, 9, 10, 12, 14, 16]   # mixolydian
        roots = [0, -2, 5, 0]
        call = [[(0, 4), (0.5, 5), (1, 7), (2, 5)], [(0, 7), (1, 5), (1.5, 4), (2.5, 2)]]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4], bar, 0.45), 0.06)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 50, 75), 0.34); M.add(b + beat / 2, M.bass(root - 24, beat * 0.45, 1.5), 0.15)
                if j % 2: M.add(b, M.clap(), 0.1)
                M.add(b + beat / 2, M.hat(), 0.05)
            if i >= 1:   # two "cell types" answer each other: plucks (prokaryote), marimba (eukaryote)
                for t0, n in call[0]: M.add(s + t0 * beat, M.pluck(r + scale[n], 0.25, 14), 0.09)
                for t0, n in call[1]: M.add(s + (t0 + 2) * beat % bar, M.marimba(r + scale[n] + 0, 0.4), 0.1)
    elif name == "bee-post":
        beat, bar, nb = bars(116); r = key + 14; hop = [0, 7, 4, 9, 7, 12, 9, 4]; roots = [0, 5, -3, 7]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4], bar, 0.4), 0.045)
            for j in range(4):
                b = s + j * beat
                M.add(b + beat / 2, M.uke([root + 4, root + 7]), 0.11)
                M.add(b, M.bass(root - 24, beat * 0.5), 0.13)
                M.add(b + beat / 4, M.hat(), 0.02); M.add(b + 3 * beat / 4, M.hat(), 0.028)
                if i:
                    M.add(b, M.kick(0.28, 50, 70), 0.2)
                    if j % 2: M.add(b, M.clap(), 0.07)
            for j in range(8):
                if j not in (3, 6): M.add(s + j * beat / 2, M.marimba(root + 12 + hop[(j + i) % 8], 0.3), 0.09)
            if i % 2:
                M.add(s + 3 * beat, M.glock(root + 24, 0.8), 0.08); M.add(s + 3.5 * beat, M.glock(root + 31, 0.8), 0.07)
    elif name == "garden-bloom":
        beat, bar, nb = bars(98); r = key + 12; bloom = [0, 4, 7, 12, 16, 19, 16, 12]; roots = [0, -3, 5, 7]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4, root + 11], bar, 0.5), 0.06)
            for j in range(8):
                M.add(s + j * beat / 2, M.uke([root + bloom[j]]), 0.11); M.add(s + j * beat / 2 + beat / 4, M.hat(), 0.022)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.bass(root - 24, beat * 0.7), 0.13 if j % 2 == 0 else 0.07)
                if i:
                    M.add(b, M.kick(0.3, 48, 68), 0.22)
                    if j % 2: M.add(b, M.clap(), 0.06)
            if i:
                M.add(s + beat, M.glock(root + 24 + bloom[i % 4], 0.9), 0.08); M.add(s + 2.5 * beat, M.glock(root + 24 + bloom[(i + 2) % 6], 0.9), 0.06)
    elif name == "ladder-climb":
        beat, bar, nb = bars(112); r = key + 12; scale = [0, 2, 4, 7, 9, 12, 14, 16, 19]   # major pentatonic, climbs like rungs
        roots = [0, 5, 7, 5]
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4], bar, 0.45), 0.055)
            for j in range(4):
                b = s + j * beat
                M.add(b, M.kick(0.3, 50, 72), 0.3); M.add(b + beat / 2, M.bass(root - 24, beat * 0.45, 1.4), 0.14)
                if j % 2: M.add(b, M.clap(), 0.09)
                M.add(b + beat / 2, M.hat(), 0.04)
            if i >= 1:   # one rung per half-beat, the top rung rings out as a glock note
                for j in range(6):
                    M.add(s + j * beat / 2, M.marimba(root + scale[(j + i) % 6], 0.35), 0.085)
                M.add(s + 3 * beat, M.glock(root + scale[6 + i % 3], 0.8), 0.08)
    elif name == "orbit-waltz":
        beat = 60 / 90; bar = 3 * beat; nb = int(total / bar) + 2; r = key + 12
        roots = [0, -4, -2, -7]; arp = [0, 7, 12, 16, 12, 7]   # a six-note circle, round and round like an orbit
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 3, root + 10], bar, 0.5), 0.065)
            M.add(s, M.bass(root - 24, beat * 1.2), 0.15)
            if i: M.add(s, M.kick(0.4, 44, 60), 0.28)
            for j in range(6):
                M.add(s + j * beat / 2, M.pluck(root + arp[j], 0.3), 0.1)
            M.add(s + beat, M.shaker(), 0.05); M.add(s + 2 * beat, M.shaker(), 0.05)
            if i >= 2: M.add(s + (i % 3) * beat, M.glock(root + 24 + arp[(i * 2) % 6], 0.9), 0.08)
    elif name == "deep-blue-drift":
        beat, bar, nb = bars(84); r = key + 12
        roots = [0, -2, -5, -7]; wave_ = [0, 4, 7, 11, 7, 4]   # rolling swell
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4, root + 7], bar, 0.4), 0.07)
            M.add(s, M.bass(root - 24, beat * 2.5, 1.2, 0.08), 0.15)
            if i:
                for j in (0, 2): M.add(s + j * beat, M.kick(0.35, 46, 62), 0.22)
                M.add(s + 3 * beat, M.shaker(), 0.05)
            for j in range(8):
                M.add(s + j * beat / 2, M.marimba(root + 12 + wave_[(j + i) % 6], 0.4), 0.07)
            if i >= 1:   # sonar ping and its echo
                M.add(s + beat, M.glock(root + 31, 1.0), 0.09); M.add(s + 2.5 * beat, M.glock(root + 31, 1.0), 0.04)
    elif name == "stargazing":
        beat, bar, nb = bars(66); r = key + 12; roots = [0, -3, -5, -7]
        scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]   # open pentatonic: every note is a star
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 4, root + 7, root + 11], bar * 1.15, 0.9), 0.085)
            M.add(s, M.bass(root - 24, bar * 0.8, 1.6), 0.11)
            for j in range(6):   # slow constellations, sparse and never on the same beat twice
                k = (i * 7 + j * 3) % len(scale); t0 = (j * 1.37 + (i % 3) * 0.41) * beat * 0.7
                if t0 < bar: M.add(s + t0, M.glock(root + 12 + scale[k], 1.4), 0.05 + 0.02 * (j % 2))
            if i >= 2:
                M.add(s + 2 * beat, M.marimba(root + 24 + scale[(i * 2) % len(scale)], 0.9), 0.045)
    elif name == "eclipse-hush":
        beat, bar, nb = bars(92); r = key + 12; roots = [0, -4, -2, -7]; arc = [0, 3, 7, 10, 12, 10, 7, 3]   # minor arc: the Moon slides across the Sun
        for i in range(nb):
            root = r + roots[i % 4]; s = i * bar
            M.add(s, M.pad([root - 12, root - 5, root + 3, root + 10], bar, 0.55), 0.07 + 0.01 * (i % 4))
            M.add(s, M.bass(root - 24, beat * 2.2, 1.2), 0.15)
            M.add(s, M.kick(0.35, 44, 60), 0.26); M.add(s + 2 * beat, M.kick(0.3, 44, 60), 0.18)
            if i: M.add(s + 3 * beat, M.shaker(), 0.05)
            for j in range(8):
                M.add(s + j * beat / 2, M.marimba(root + 12 + arc[(j + i) % 8], 0.35), 0.075)
            if i >= 3:   # the corona appears: bright glock shimmer
                for t0, n in ((0, 24), (1.5, 28), (3, 31)): M.add(s + t0 * beat, M.glock(root + n, 0.9), 0.07)
    else:
        (music_gen.build if name in music_gen.DESC else music_more.build)(name, M, total, key)


def _soften(style, M):
    """The 2026-12 styles get a gentle top-end roll-off so noise hats and saws never sound harsh."""
    if style in music_more.DESC:
        M.buf = np.convolve(M.buf, np.ones(3) / 3, "same")


def render(sim, prefer, total, starts, out, style=None):
    """Writes a mono 48 kHz music bed with whooshes at each cut. Returns the style used."""
    style = style or pick(sim, prefer)
    if not any(e["sim"] == sim for e in _log()) and style in {e["style"] for e in _log()} and not os.environ.get("MUSIC_ALLOW_REUSE"):
        raise SystemExit(f"music.py: '{style}' was already used by another video. Every new simulation gets a NEW song "
                         "(Diego, 2026-12-22): omit style= so one is picked automatically, or set MUSIC_ALLOW_REUSE=1 only if Diego asked for that exact track.")
    seed = int(hashlib.md5(sim.encode()).hexdigest()[:8], 16)
    key = 45 + seed % 7                        # each sim gets its own key, so even a repeated style differs
    M = Mix(total, seed)
    _style(style, M, total, key); _soften(style, M)
    for s in starts[1:]:                       # whoosh into every transition
        t = M.tt(0.6); nz = np.convolve(M.rng.standard_normal(len(t)), np.ones(6) / 6, "same")
        M.add(max(0, s - 0.35), np.sin(np.pi * t / 0.6) ** 2 * nz, 0.22)
    mus = M.buf; n = len(mus); fl = int(2.5 * SR); fi = int(0.3 * SR)
    mus[-fl:] *= np.linspace(1, 0, fl); mus[:fi] *= np.linspace(0, 1, fi)
    mus = np.tanh(1.3 * mus / (np.abs(mus).max() + 1e-9)) ; mus = mus / (np.abs(mus).max() + 1e-9) * 0.9
    with wave.open(out, "w") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((mus * 32000).astype(np.int16).tobytes())
    _remember(sim, style)
    print("music:", style, "key", key)
    return style


if __name__ == "__main__":   # preview every style: python music.py <outdir>
    import sys
    d = sys.argv[1] if len(sys.argv) > 1 else "."
    for s in STYLES:
        M = Mix(20, 7); _style(s, M, 20, 48); _soften(s, M); x = M.buf / (np.abs(M.buf).max() + 1e-9) * 0.9
        with wave.open(os.path.join(d, s + ".wav"), "w") as wv:
            wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((x * 32000).astype(np.int16).tobytes())
        print(s)
