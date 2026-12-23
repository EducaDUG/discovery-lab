"""Modern electro/pop-dance production for the recipe styles (Diego, 2026-12-23: "less like a xylophone, more
exciting, real electro modern music"). Fully synthesised: supersaw chords, sub bass, saw/square leads, echoing
synth plucks, punchy kick + clap, sidechain pump, noise risers and crashes. Used by music_gen.build()."""
import numpy as np

SR = 48000
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


_K = {}


def lp(x, fc):
    """One-pole low-pass as a truncated exponential-kernel convolution (no scipy needed)."""
    key = int(fc)
    if key not in _K:
        a = 1 - np.exp(-2 * np.pi * fc / SR); n = int(min(4000, 6 / a)) + 1
        _K[key] = a * (1 - a) ** np.arange(n)
    return np.convolve(x, _K[key])[:len(x)]


def lp2(x, fc): return lp(lp(x, fc), fc)


def hp(x, fc): return x - lp(x, fc)


class Rig:
    def __init__(self, M, bpm):
        self.M, self.n, self.rng = M, M.n, M.rng
        self.dr, self.ms, self.kicks = np.zeros(self.n), np.zeros(self.n), []
        self.bpm = bpm

    def _put(self, buf, t0, sig, g):
        a = int(t0 * SR)
        if a < 0 or a >= self.n: return
        e = min(self.n, a + len(sig)); buf[a:e] += g * sig[:e - a]

    def tt(self, d): return np.arange(int(d * SR)) / SR

    # ---------- drums
    def kick(self, t0, g=0.34):
        t = self.tt(0.42); f = 46 + 130 * np.exp(-t * 42)
        body = np.exp(-t * 9) * np.sin(2 * np.pi * np.cumsum(f) / SR)
        click = np.exp(-t * 300) * self.rng.standard_normal(len(t)) * 0.15
        self._put(self.dr, t0, np.tanh(1.6 * (body + click)), g); self.kicks.append(t0)

    def clap(self, t0, g=0.17):
        t = self.tt(0.35); env = sum(np.exp(-np.clip(t - o, 0, None) * 70) * (t >= o) for o in (0, .011, .022)) + .45 * np.exp(-t * 11)
        n = hp(lp(self.rng.standard_normal(len(t)), 7000), 700)
        self._put(self.dr, t0, env * n, g)

    def snare(self, t0, g=0.16):
        t = self.tt(0.3); n = hp(lp(self.rng.standard_normal(len(t)), 8000), 500)
        self._put(self.dr, t0, np.exp(-t * 17) * (n + .6 * np.sin(2 * np.pi * 185 * t)), g)

    def hat(self, t0, open_=False, g=0.05):
        t = self.tt(0.28 if open_ else 0.05); n = hp(self.rng.standard_normal(len(t)), 6500)
        self._put(self.dr, t0, np.exp(-t * (16 if open_ else 110)) * n, g * (1.3 if open_ else 1))

    def crash(self, t0, g=0.12):
        t = self.tt(1.6); n = hp(self.rng.standard_normal(len(t)), 3500)
        self._put(self.dr, t0, np.exp(-t * 2.8) * n, g)

    def riser(self, t0, d, g=0.14):
        t = self.tt(d); n = self.rng.standard_normal(len(t)); r = (t / d) ** 2.2
        n = hp(n, 400 + 6000 * (t / d).mean()) * 0.7 + hp(n, 3000) * 0.3
        saw = (2 * ((hz(60) * (1 + 3 * t / d) * t) % 1) - 1) * 0.15
        self._put(self.dr, t0, r * (n + saw), g)

    # ---------- synth voices
    def supersaw(self, t0, notes, d, g=0.05, cut=3200, voices=6, det=0.011):
        t = self.tt(d); env = np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.06)
        w = np.zeros(len(t))
        for m in notes:
            f = hz(m)
            for v in range(voices):
                dt = det * ((v / (voices - 1)) - .5) * 2
                w += 2 * (((f * (1 + dt)) * t + v * 0.173) % 1) - 1
        w /= len(notes) * voices / 2
        w = lp(w, cut) * env
        self._put(self.ms, t0, w, g)

    def sub(self, t0, m, d, g=0.2):
        t = self.tt(d); f = hz(m); env = np.minimum(1, t / 0.006) * np.exp(-t * (0.7 / d)) * np.minimum(1, (d - t) / 0.02)
        w = np.sin(2 * np.pi * f * t) + 0.35 * lp(np.tanh(3 * (2 * ((f * t) % 1) - 1)), 520)
        self._put(self.ms, t0, np.tanh(1.4 * w) * env, g)

    def lead(self, t0, m, d, g=0.06, bright=True, square=False):
        """Festival supersaw lead: five detuned saws, fast attack, gated decay, octave layer, no vibrato."""
        d = max(d, 0.12); t = self.tt(d); f = hz(m); env = np.minimum(1, t / 0.004) * (0.45 + 0.55 * np.exp(-t * 9)) * np.minimum(1, (d - t) / 0.03)
        w = np.zeros(len(t))
        for dt in (-0.013, -0.006, 0, 0.006, 0.013):
            w += 2 * ((f * (1 + dt) * t + dt * 40) % 1) - 1
        w += 0.5 * (2 * ((f * 2 * t) % 1) - 1)
        w /= 5.5
        sweep = np.exp(-t * 14)
        w = lp(w, 2600) * (1 - sweep) + lp(w, 9000) * sweep
        self._put(self.ms, t0, np.tanh(1.6 * w) * env, g)

    def pluck(self, t0, m, d=0.22, g=0.07, echo=True):
        t = self.tt(d); f = hz(m)
        saw = 2 * ((f * t) % 1) - 1 + 0.6 * (2 * ((f * 1.005 * t + .3) % 1) - 1)
        env = np.exp(-t * 17)
        w = lp(saw, 700) * (1 - env) + lp(saw, 7000) * env
        w = w * np.exp(-t * 11) * np.minimum(1, t / 0.003)
        self._put(self.ms, t0, w, g)
        if echo:
            beat = 60 / self.bpm
            for k, gg in ((.75, .45), (1.5, .22)): self._put(self.ms, t0 + beat * .5 * k, w, g * gg)

    def stab(self, t0, notes, d=0.16, g=0.07):
        t = self.tt(d); env = np.exp(-t * 14) * np.minimum(1, t / 0.003)
        w = sum(2 * ((hz(m) * (1 + e) * t) % 1) - 1 for m in notes for e in (-.004, .004)) / (len(notes) * 2 / 2)
        self._put(self.ms, t0, lp(w, 4500) * env, g)

    # ---------- mixdown with sidechain pump
    def mix(self, depth=0.72):
        duck = np.ones(self.n); L = int(0.2 * SR); x = np.arange(L) / SR
        shape = 1 - depth * np.exp(-x / 0.075) * (x > 0)
        shape = np.minimum(1, shape + np.clip(x - 0.0, 0, None) * 0)
        for k in self.kicks:
            a = int(k * SR)
            if 0 <= a < self.n: e = min(self.n, a + L); duck[a:e] = np.minimum(duck[a:e], shape[:e - a])
        out = self.dr + self.ms * duck
        out = np.tanh(1.5 * out) / np.tanh(1.5)
        self.M.buf += out
