"""Synth library for 雨やどりレコード. numpy only.

Everything is rendered into *circular* buffers (one loop long): notes wrap round the
end, and filters, echoes and reverb are FFT products over the whole loop. So each loop
is seamless by construction, tails included.
"""
import re
import numpy as np

SR = 44100
TAU = 2 * np.pi


# ---------- pitch and text helpers ----------
_PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def midi(name):
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", name)
    return _PC[m[1]] + {"": 0, "#": 1, "b": -1}[m[2]] + 12 * (int(m[3]) + 1)


def hz(m):
    return 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)


def parse_line(text, bpb):
    """'F#5/1.5 r/.5 | ...' -> [(start_beat, dur_beats, midi)]; every bar must be full."""
    out, bar = [], 0
    for chunk in text.split("|"):
        pos = 0.0
        for tok in chunk.split():
            n, d = tok.split("/")
            d = float(d)
            if n != "r":
                out.append((bar * bpb + pos, d, midi(n)))
            pos += d
        assert abs(pos - bpb) < 1e-6, f"bar {bar + 1} has {pos} beats: {chunk}"
        bar += 1
    return out


# ---------- causal analogue responses, applied by FFT ----------
def f_axis(n):
    return np.fft.rfftfreq(n, 1 / SR)


def lp(f, fc, q=0.707):
    w = f / fc
    return 1 / (1 - w * w + 1j * w / q)


def hp(f, fc, q=0.707):
    w = f / fc
    return -w * w / (1 - w * w + 1j * w / q)


def lp1(f, fc):
    return 1 / (1 + 1j * f / fc)


def bp(f, fc, q):
    w = f / fc
    return (1j * w / q) / (1 - w * w + 1j * w / q)


def peak(f, fc, db, q=1.0):
    a, w = 10 ** (db / 40), f / fc
    return (1 - w * w + 1j * w * a / q) / (1 - w * w + 1j * w / (a * q))


def hishelf(f, fc, db):
    a, w = 10 ** (db / 20), 1j * f / fc
    return (1 + a * w) / (1 + w)


def loshelf(f, fc, db):
    a, w = 10 ** (db / 20), 1j * f / fc
    return (a + w) / (1 + w)


def filt(x, fn, tail=0.03):
    """Filter a one-shot (zero padded)."""
    n = x.shape[-1] + int(tail * SR)
    m = 1 << int(np.ceil(np.log2(n + 256)))
    y = np.fft.irfft(np.fft.rfft(x, m) * fn(f_axis(m)), m)
    return y[..., :n]


def cfilt(x, fn):
    """Filter a whole loop, circularly."""
    n = x.shape[-1]
    return np.fft.irfft(np.fft.rfft(x) * fn(f_axis(n)), n)


# ---------- envelopes ----------
def fade(x, a=0.002, r=0.02):
    n = x.shape[-1]
    na, nr = min(n, max(2, int(a * SR))), min(n, max(2, int(r * SR)))
    x = x.copy()
    x[..., :na] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na)
    x[..., n - nr:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, nr + 1) / nr)
    return x


def env(n, a, d, s, r_at, r):
    """attack, decay time constant to level s, release from r_at seconds over r seconds."""
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    e = np.sin(e * np.pi / 2) ** 2
    e = e * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d))
    rel = np.clip((t - r_at) / r, 0, 1)
    return e * (0.5 + 0.5 * np.cos(np.pi * rel))


def smooth(x, sec, times=2):
    w = max(1, int(sec * SR))
    for _ in range(times):
        p = np.concatenate([np.full(w // 2 + 1, x[0]), x, np.full(w - w // 2 - 1, x[-1])])
        c = np.cumsum(p)
        x = (c[w:] - c[:-w]) / w
    return x


# ---------- sound sources ----------
def modes(freqs, amps, decays, dur, rng=None, phases=None):
    """Sum of decaying sines (exact, no aliasing), done as one matrix product."""
    f, a, d = (np.asarray(v, float) for v in (freqs, amps, decays))
    keep = (f < 19000) & (np.abs(a) > 1e-6)
    f, a, d = f[keep], a[keep], d[keep]
    if phases is None:
        phases = rng.uniform(0, TAU, f.size) if rng is not None else np.zeros(f.size)
    else:
        phases = np.asarray(phases)[keep]
    n, B = int(dur * SR), 512
    I = n // B + 1
    z = (-d + 1j * TAU * f) / SR
    coarse = np.exp(np.outer(np.arange(I) * B, z)) * (a * np.exp(1j * phases))
    fine = np.exp(np.outer(z, np.arange(B)))
    return (coarse.real @ fine.imag + coarse.imag @ fine.real).reshape(-1)[:n]


TN = 4096


def table(amps, phases=None):
    """One cycle from harmonic amplitudes (index 0 = fundamental)."""
    s = np.zeros(TN // 2 + 1, complex)
    k = len(amps)
    s[1:k + 1] = np.asarray(amps) * (-0.5j * TN) * (1 if phases is None else np.exp(1j * phases))
    t = np.fft.irfft(s, TN)
    return np.append(t, t[0])


def read(tab, ph):
    p = (ph % 1.0) * TN
    i = p.astype(np.int64)
    fr = p - i
    i = np.minimum(i, TN - 1)
    return tab[i] * (1 - fr) + tab[i + 1] * fr


def harm(f0, top=16000, kmax=400):
    return np.arange(1, max(2, min(kmax, int(top / f0)) + 1))


def saw_amps(f0, cut, slope=2.0, top=16000):
    k = harm(f0, top)
    return (1 / k) / (1 + (k * f0 / cut) ** (2 * slope)) ** 0.5


def pulse_amps(f0, duty, cut=9000, top=16000):
    k = harm(f0, top)
    return np.sin(np.pi * k * duty) / k / (1 + (k * f0 / cut) ** 4) ** 0.5


def morph(ph, tabs, pos):
    """Read between tables; pos 0..len-1 per sample = brightness."""
    pos = np.clip(pos, 0, len(tabs) - 1.0001)
    out = np.zeros(ph.size)
    for i, t in enumerate(tabs):
        w = np.maximum(0, 1 - np.abs(pos - i))
        if w.any():
            out += w * read(t, ph)
    return out


def noise(rng, dur):
    return rng.standard_normal(int(dur * SR))


# ---------- plucked and struck ----------
def nylon(m, vel, dur, rng, bright=1.0, pos=0.27, damp=1.0, body=True):
    f0 = float(hz(m))
    k = harm(f0, 9000, 45)
    a = np.abs(np.sin(np.pi * k * pos)) / k ** 1.15 * np.exp(-k * f0 / ((1300 + 2300 * vel) * bright))
    d = damp * (1.0 + f0 / 260 + 0.05 * (k * f0 / 200) ** 1.35)
    fk = k * f0 * np.sqrt(1 + 4e-5 * k * k)
    L = dur + 0.12
    x = modes(np.r_[fk, fk * 1.0006], np.r_[a, a * 0.45], np.r_[d * 1.7, d * 0.75], L, rng)
    nz = filt(noise(rng, 0.012) * np.exp(-np.arange(int(0.012 * SR)) / 120), lambda f: bp(f, 1900, 0.8))
    x[:nz.size] += nz[:x.size] * 0.07 * vel * a.max()
    x = fade(x, 0.0012, 0.12)
    if body:
        x = filt(x, lambda f: peak(f, 112, 4, 2.5) * peak(f, 215, 4, 2) * peak(f, 430, 2.5, 1.5) * peak(f, 1100, -2, 1) * hp(f, 85))
    return x * (0.35 + 0.65 * vel)


def piano(m, vel, dur, rng):
    f0 = float(hz(m))
    k = harm(f0, 11000, 48)
    B = 3.2e-4 * 2 ** ((m - 60) / 9.0)
    fk = k * f0 * np.sqrt(1 + B * k * k)
    a = k ** -0.85 * np.exp(-k * f0 / (900 + 3000 * vel ** 1.4)) * (0.15 + np.abs(np.sin(np.pi * k / 7.6)))
    d = 0.42 * 2 ** ((m - 60) / 15) * (1 + 0.14 * k)
    F, A, D = [], [], []
    for c, g in ((-0.55, 0.36), (0.1, 0.4), (0.75, 0.3)):
        r = 2 ** (c / 1200)
        F += [fk * r, fk * r]
        A += [a * g * 0.72, a * g * 0.30]
        D += [d * 3.4, d * 0.8]
    x = modes(np.concatenate(F), np.concatenate(A), np.concatenate(D), dur + 0.2, rng)
    kn = modes([92, 143, 231, 370, 610, 1240], [1, .8, .7, .5, .3, .12], [38, 42, 50, 60, 80, 140], 0.12, rng)
    x[:kn.size] += kn * 0.028 * (0.3 + vel)
    x = fade(x, 0.0016, 0.2)
    return x * (0.25 + 0.75 * vel)


def upright(m, vel, dur, rng):
    f0 = float(hz(m))
    k = harm(f0, 2600, 26)
    a = np.abs(np.sin(np.pi * k * 0.21)) / k ** 1.0 * np.exp(-k * f0 / (420 + 500 * vel))
    d = 1.1 + 0.42 * k
    x = modes(k * f0, a, d, dur + 0.09, rng)
    g = (k >= 2) & (k <= 9)
    mw = modes(k[g] * f0 * 1.0009, a[g] * 0.9, 1.6 + 0.3 * k[g], dur + 0.09, rng)
    t = np.arange(x.size) / SR
    x = x + mw * (1 - np.exp(-t / 0.05))
    th = filt(noise(rng, 0.02) * np.exp(-np.arange(int(0.02 * SR)) / 250), lambda f: lp(f, 700) * hp(f, 90))
    x[:th.size] += th[:x.size] * 0.10 * vel
    x = fade(x, 0.004, 0.09)
    x = filt(x, lambda f: peak(f, 98, 2.5, 1.2) * peak(f, 700, 3, 1.2) * hp(f, 32))
    return x * (0.4 + 0.6 * vel)


def epiano(m, vel, dur, rng, attack=0.002, trem=0.0):
    f0 = float(hz(m))
    x = modes(np.array([1, 2, 3, 4, 5.0, 7.1]) * f0,
              [1, 0.32 * vel, 0.16 * vel, 0.05 * vel, 0.03 * vel, 0.09 * vel],
              np.array([0.9, 1.6, 2.6, 4, 6, 16]) * (1 + f0 / 900), dur + 0.25, rng)
    x = fade(x, attack, 0.25)
    return x * (0.35 + 0.65 * vel)


def clav(m, vel, dur, rng, mute=False, wah=1.0):
    """Clavinet: struck string, narrow pickup comb, filter that quacks shut."""
    f0 = float(hz(m))
    k = harm(f0, 9500, 60)
    n = int((dur + 0.03) * SR)
    t = np.arange(n) / SR
    a = (np.abs(np.sin(np.pi * k * 0.13)) + 0.08) * np.abs(np.sin(np.pi * k * 0.42) + 0.15) / k ** 0.55
    d = (22.0 if mute else 2.6) + 0.12 * k
    fc = 620 + (2300 * vel * wah) * np.exp(-t / 0.075)
    x = np.zeros(n)
    ph = rng.uniform(0, 1, k.size)
    for i, kk in enumerate(k):
        r = kk * f0 / fc
        g = a[i] / np.sqrt((1 - r * r) ** 2 + (r / 1.9) ** 2) * np.exp(-d[i] * t)
        x += g * np.sin(TAU * (kk * f0 * t + ph[i]))
    tick = filt(noise(rng, 0.004), lambda f: bp(f, 3000, 0.9))
    x[:min(n, tick.size)] += tick[:n] * 0.25 * vel
    return fade(filt(x, lambda f: hp(f, 170) * peak(f, 1700, 3, 1)), 0.0012, 0.03) * (0.3 + 0.7 * vel)


def musicbox(m, vel, dur, rng):
    f0 = float(hz(m))
    x = modes(np.array([1, 1.0013, 2.0, 3.01, 5.43, 8.9]) * f0,
              [1, 0.4, 0.10, 0.05, 0.16 * vel, 0.05 * vel],
              np.array([1.5, 1.1, 3, 5, 9, 18]) * (0.6 + f0 / 1600), dur, rng)
    tk = filt(noise(rng, 0.005), lambda f: bp(f, 4200, 1.2))
    x[:tk.size] += tk * 0.05 * vel
    return fade(x, 0.0015, 0.3) * (0.4 + 0.6 * vel)


# ---------- sustained ----------
def vib_phase(f0, n, rate, cents, delay, rng, bend=None):
    t = np.arange(n) / SR
    v = cents / 1200 * np.sin(TAU * (rate * t + rng.uniform())) * np.clip((t - delay) / 0.35, 0, 1)
    if bend is not None:
        v = v + bend / 12
    return rng.uniform() + np.cumsum(f0 * 2 ** v) / SR


def strings(m, vel, dur, rng, attack=0.09, release=0.35, cut=3200, voices=6, decay=None):
    """Section of detuned saws, spread in stereo."""
    f0 = float(hz(m))
    n = int((dur + release) * SR)
    e = env(n, attack, decay or 9, 0.0 if decay else 0.85, dur, release)
    tabs = [table(saw_amps(f0, cut * c)) for c in (0.35, 0.7, 1.15)]
    pos = (0.4 + 1.5 * vel) * e / max(e.max(), 1e-6)
    out = np.zeros((2, n))
    for i in range(voices):
        det = (i - (voices - 1) / 2) / voices * 17 + rng.normal(0, 1.5)
        ph = vib_phase(f0 * 2 ** (det / 1200), n, rng.uniform(4.9, 6.1), 7, 0.15, rng)
        y = morph(ph, tabs, pos)
        p = (i / (voices - 1) - 0.5) * 1.3 if voices > 1 else 0
        out[0] += y * np.cos((p + 1) * np.pi / 4)
        out[1] += y * np.sin((p + 1) * np.pi / 4)
    out = filt(out * e, lambda f: peak(f, 480, 2, 1) * peak(f, 2600, 2, 1.2) * hp(f, 160))
    return out / np.sqrt(voices) * (0.3 + 0.7 * vel)


def brass(m, vel, dur, rng, voices=3):
    f0 = float(hz(m))
    n = int((dur + 0.07) * SR)
    t = np.arange(n) / SR
    e = env(n, 0.018, 0.10, 0.72, dur, 0.07)
    tabs = [table(saw_amps(f0, c, 1.6)) for c in (500, 1300, 2700, 4800)]
    bright = (3.0 * vel) * (0.55 + 0.45 * np.exp(-t / 0.09)) * np.minimum(1, t / 0.03)
    out = np.zeros((2, n))
    for i in range(voices):
        bend = -0.7 * np.exp(-t / 0.016) - 0.8 * np.clip((t - dur) / 0.07, 0, 1)
        ph = vib_phase(f0 * 2 ** (rng.normal(0, 5) / 1200), n, 5.2, 8, 0.2, rng, bend)
        y = morph(ph, tabs, bright)
        p = (i - 1) * 0.4
        out[0] += y * np.cos((p + 1) * np.pi / 4)
        out[1] += y * np.sin((p + 1) * np.pi / 4)
    out = filt(out * e, lambda f: peak(f, 1250, 4, 1) * hp(f, 180))
    return out / voices ** 0.5 * (0.3 + 0.7 * vel)


def organ(m, vel, dur, rng, bars=(0.9, 0.5, 1, 0.35, 0.12, 0.2, 0.05, 0.08), a=0.006, r=0.05, rate=6.2, depth=5):
    """Drawbars 16' 5 1/3' 8' 4' 2 2/3' 2' 1 3/5' 1' at half-pitch table."""
    f0 = float(hz(m)) / 2
    am = np.zeros(16)
    for idx, b in zip((1, 3, 2, 4, 6, 8, 10, 16), bars):
        if idx * f0 < 14000:
            am[idx - 1] = b
    n = int((dur + r) * SR)
    ph = vib_phase(f0, n, rate, depth, 0, rng)
    return read(table(am), ph) * env(n, a, 5, 0.9, dur, r) * (0.4 + 0.6 * vel)


def mono_line(notes, spb, amp_sets, rng, glide=0.03, vib=(5.0, 14, 0.22), dip=0.45, bright=0.9,
              attack=0.05, release=0.11, breath=0.0, breath_hz=2600, trem=0.07, bend_in=0.0):
    """One legato phrase, one voice, continuous phase. notes: [(t0 s, dur s, midi, vel)] from t=0."""
    end = notes[-1][0] + notes[-1][1]
    n = int((end + release + 0.05) * SR)
    t = np.arange(n) / SR
    pit = np.full(n, float(notes[0][2]))
    amp = np.zeros(n)
    since = np.zeros(n)
    for i, (t0, d, m, v) in enumerate(notes):
        i0 = int(t0 * SR)
        i1 = n if i == len(notes) - 1 else int(notes[i + 1][0] * SR)
        pit[i0:i1] = m
        tt = t[i0:i1] - t0
        e = v * (0.86 + 0.20 * np.exp(-tt / 0.16) + 0.05 * np.minimum(1, tt / 0.6))
        if i > 0:
            e = e * (1 - dip * np.exp(-tt / 0.018))
        amp[i0:i1] = e
        since[i0:i1] = tt
        if bend_in:
            pit[i0:i1] -= bend_in * np.exp(-tt / 0.05)
    pit = smooth(pit, glide)
    amp *= np.minimum(1, t / attack) * (0.5 + 0.5 * np.cos(np.pi * np.clip((t - end) / release, 0, 1)))
    amp = smooth(amp, 0.012)
    v = np.clip((since - vib[2]) / 0.3, 0, 1)
    lfo = np.sin(TAU * (vib[0] * t + 0.25 * np.sin(TAU * 0.31 * t) + rng.uniform()))
    v = smooth(v, 0.04)
    f = hz(pit + vib[1] / 100 * v * lfo)
    ph = np.cumsum(f) / SR
    fm = float(f.max())
    tabs = [table([a if (k + 1) * fm < 17000 else 0 for k, a in enumerate(s)]) for s in amp_sets]
    x = morph(ph, tabs, bright * (len(tabs) - 1) * np.clip(amp, 0, 1) * (1 + 0.15 * v * lfo))
    x *= amp * (1 + trem * v * lfo)
    if breath:
        nz = filt(rng.standard_normal(n), lambda f_: bp(f_, breath_hz, 0.6) * lp(f_, 8000), 0)[:n]
        chiff = np.zeros(n)
        for t0, d, m, vel in notes:
            i0 = int(t0 * SR)
            q = np.arange(min(n - i0, int(0.12 * SR))) / SR
            chiff[i0:i0 + q.size] += (q / 0.012) * np.exp(1 - q / 0.012)
        x += nz * breath * (amp * 0.6 + 1.3 * chiff * amp.clip(0.15))
    return x


FLUTE = ([1, .16, .05, .015], [1, .42, .16, .06, .03, .01], [1, .62, .34, .15, .08, .04, .02])
MELODICA = ([1, .3, .35, .12, .15, .05], [1, .55, .75, .3, .42, .2, .22, .1, .1], [1, .7, .9, .5, .6, .35, .35, .2, .2, .12, .1])


# ---------- drums ----------
def kick(rng, f1=48, f0=150, tau=0.028, decay=0.16, click=0.25, dur=0.45):
    t = np.arange(int(dur * SR)) / SR
    ph = f1 * t + (f0 - f1) * tau * (1 - np.exp(-t / tau))
    x = np.sin(TAU * ph) * np.exp(-t / decay)
    x = np.tanh(1.5 * x) / 1.1
    c = filt(noise(rng, 0.006) * np.exp(-np.arange(int(0.006 * SR)) / 60), lambda f: bp(f, 2600, 0.7))
    x[:c.size] += c * click
    return fade(x, 0.0012, 0.08)


def snare(rng, tone=190, decay=0.11, body=0.7, bright=5200, dur=0.35):
    b = modes([tone, tone * 1.72, tone * 2.4], [1, .5, .2], [24, 32, 45], dur, None)
    t = np.arange(b.size) / SR
    nz = noise(rng, dur)[:b.size] * (np.exp(-t / decay) * 0.7 + 0.5 * np.exp(-t / 0.012))
    nz = filt(nz, lambda f: hp(f, 900) * lp(f, bright) * peak(f, 2200, 3, 1), 0)[:b.size]
    return fade(body * b + 0.55 * nz, 0.0008, 0.06)


def rim(rng, f=1650, dur=0.12):
    x = modes([f * .31, f * .62, f, f * 1.63, f * 2.2], [.4, .5, 1, .5, .25], [55, 65, 80, 120, 170], dur, rng)
    return fade(x, 0.0006, 0.02)


_MF = {}


def metal(rng, dur, decay, lo=3200, hi=14500, count=70, seed=5):
    """Cymbal: many inharmonic partials (same metal every hit) plus air."""
    key = (lo, hi, count, seed)
    if key not in _MF:
        r = np.random.default_rng(seed)
        f = np.exp(r.uniform(np.log(lo), np.log(hi), count))
        _MF[key] = (f, r.uniform(0.3, 1, count) * (f / lo) ** -0.25, r.uniform(0.7, 1.4, count))
    f, a, d = _MF[key]
    x = modes(f, a, d * decay, dur, rng) / np.sqrt(count)
    t = np.arange(x.size) / SR
    nz = filt(noise(rng, dur)[:x.size] * np.exp(-t * decay), lambda f_: hp(f_, lo * 1.3) * lp(f_, 13000), 0)[:x.size]
    return fade(x + 0.35 * nz, 0.0008, min(0.05, dur / 3))


def hat(rng, open_=False, dur=None):
    return metal(rng, dur or (0.30 if open_ else 0.07), 9 if open_ else 65)


def ride(rng, dur=1.0):
    x = metal(rng, dur, 3.6, 2400, 12000, 60, 11)
    p = modes([2950, 4400, 5230, 780], [1, .7, .5, .25], [12, 16, 18, 14], dur, rng)
    return fade(x + 0.35 * p[:x.size], 0.0008, 0.2)


def shaker(rng, dur=0.09, fc=7000, a=0.018):
    n = int(dur * SR)
    t = np.arange(n) / SR
    e = (t / a) * np.exp(1 - t / a)
    return fade(filt(rng.standard_normal(n) * e, lambda f: bp(f, fc, 1.1) * hp(f, 3200) * lp(f, 12000), 0)[:n], 0.001, 0.02)


def brush(rng, dur=0.35, fc=3300, a=0.09):
    n = int(dur * SR)
    t = np.arange(n) / n
    e = np.sin(np.pi * t ** 0.8) ** 1.5 * (1 + 0.25 * np.sin(TAU * 9 * t))
    return filt(rng.standard_normal(n) * e, lambda f: bp(f, fc, 0.6) * hp(f, 900) * lp(f, 8500), 0)[:n]


def brush_tap(rng, dur=0.16):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = filt(rng.standard_normal(n) * np.exp(-t / 0.028), lambda f: bp(f, 2400, 0.5) * lp(f, 7500), 0)[:n]
    return fade(x + 0.5 * modes([210, 340], [1, .5], [40, 55], dur, None), 0.002, 0.04)


def clap(rng):
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    e = 0.6 * np.exp(-t / 0.075)
    for d in (0, 0.011, 0.021):
        e += (t >= d) * np.exp(-np.maximum(0, t - d) / 0.004)
    return fade(filt(rng.standard_normal(n) * e, lambda f: bp(f, 1500, 0.9) * hp(f, 600) * lp(f, 7500), 0)[:n], 0.001, 0.05)


def tom(rng, f=110, dur=0.45):
    t = np.arange(int(dur * SR)) / SR
    ph = f * t + f * 0.5 * 0.03 * (1 - np.exp(-t / 0.03))
    x = np.sin(TAU * ph) * np.exp(-t / 0.13) + 0.3 * np.sin(TAU * ph * 1.58) * np.exp(-t / 0.06)
    nz = filt(rng.standard_normal(t.size) * np.exp(-t / 0.02), lambda f_: lp(f_, 2500), 0)[:t.size]
    return fade(x + 0.15 * nz, 0.001, 0.08)


def conga(rng, f=210, dur=0.3, slap=False):
    x = modes([f, f * 1.52, f * 2.1, f * 3.2], [1, .35, .2, .1], [14, 24, 35, 50], dur, None)
    nz = filt(noise(rng, 0.02), lambda f_: bp(f_, 2200 if slap else 1100, 0.8))
    x[:nz.size] += nz * (0.35 if slap else 0.12)
    return fade(x, 0.001, 0.06)


def drip(rng, m, vel=1.0):
    """Water drop: a bubble tone whose pitch springs upward, with a tiny splash before it."""
    f0 = float(hz(m))
    t = np.arange(int(0.22 * SR)) / SR
    f = f0 * (0.82 + 0.18 * (1 - np.exp(-t / 0.018)) + 0.30 * np.clip(t / 0.22, 0, 1))
    x = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.034)
    x += 0.35 * np.sin(TAU * np.cumsum(f * 2.31) / SR) * np.exp(-t / 0.011)
    s = filt(noise(rng, 0.006), lambda f_: bp(f_, 5200, 1))
    x[:s.size] += s * 0.10
    return fade(x, 0.0015, 0.05) * vel


# ---------- song container and mixing ----------
def pan2(x, p):
    return np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)])


def smooth_int(x):
    """Nearest integer with no prime factor above 7."""
    x, k = int(round(x)), 0
    while True:
        for c in (x + k, x - k):
            r = c
            for p in (2, 3, 5, 7):
                while r % p == 0:
                    r //= p
            if r == 1:
                return c
        k += 1


class Song:
    def __init__(s, id_, bpm, bars, bpb, seed):
        s.id, s.bars, s.bpb = id_, bars, bpb
        s.N = bars * bpb * smooth_int(60 / bpm * SR)  # FFT-friendly beat length, bpm moves < 0.3 %
        s.L = s.N / SR
        s.spb = s.L / (bars * bpb)
        s.bpm = 60 / s.spb
        s.rng = np.random.default_rng(seed)
        s.bus, s.kicks, s.mel, s.chords = {}, [], [], []
        s.swing = 0.5
        s.cache = {}

    def warp(s, beat):
        b = np.floor(beat)
        x = beat - b
        w = s.swing
        return b + (x * 2 * w if x < 0.5 else w + (x - 0.5) * 2 * (1 - w))

    def time(s, beat, human=0.0):
        return s.warp(beat) * s.spb + (np.clip(s.rng.normal(0, human), -2 * human, 2 * human) if human else 0)

    def add(s, name, t, x, g=1.0, pan=0.0):
        if name not in s.bus:
            s.bus[name] = np.zeros((2, s.N))
        if x.ndim == 1:
            x = pan2(x, pan)
        i = int(round(t * SR)) % s.N
        b, k = s.bus[name], 0
        while k < x.shape[1]:
            m = min(x.shape[1] - k, s.N - i)
            b[:, i:i + m] += x[:, k:k + m] * g
            k, i = k + m, 0

    def note(s, name, fn, beat, dur, m, vel, pan=0.0, human=0.005, g=1.0, variants=3, **kw):
        """Play fn(m, vel, seconds, rng) with humanised time and velocity; reuses a few takes."""
        v = float(np.clip(vel * (1 + s.rng.normal(0, 0.05)), 0.05, 1.1))
        secs = (s.warp(beat + dur) - s.warp(beat)) * s.spb
        key = (name, fn.__name__, m, round(v * 8), round(secs, 2), s.rng.integers(variants), tuple(sorted(kw.items())))
        if key not in s.cache:
            s.cache[key] = fn(m, round(v * 8) / 8, secs, s.rng, **kw)
        s.add(name, s.time(beat, human), s.cache[key], g * v / max(round(v * 8) / 8, .1), pan)

    def hits(s, name, make, bar, pat, g=1.0, pan=0.0, human=0.003, takes=4, kick_=False, div=4):
        """pat: one char per 1/div beat. X loud, x normal, - ghost, . rest"""
        pool = s.cache.setdefault(("hit", name, make), [])
        while len(pool) < takes:
            pool.append(make(s.rng))
        for i, c in enumerate(pat.replace(" ", "")):
            v = {"X": 1.0, "x": 0.72, "-": 0.36}.get(c)
            if v:
                b = bar * s.bpb + i / div
                t = s.time(b, human)
                s.add(name, t, pool[s.rng.integers(takes)], g * v * (1 + s.rng.normal(0, 0.06)), pan)
                if kick_:
                    s.kicks.append((t, v))

    def melody(s, text, bpb=None):
        n = parse_line(text, bpb or s.bpb)
        return n

    def phrases(s, notes, gap=0.05):
        """Split a line at rests."""
        out = [[notes[0]]]
        for a, b in zip(notes, notes[1:]):
            if b[0] - (a[0] + a[1]) > gap:
                out.append([])
            out[-1].append(b)
        return out

    def sing(s, name, notes, amp_sets, g=1.0, pan=0.0, vel=None, human=0.008, legato=1.0, **kw):
        s.mel += notes
        for ph in s.phrases(notes):
            t0 = s.time(ph[0][0], human)
            seq = []
            for (b, d, m) in ph:
                t = s.warp(b) * s.spb - s.warp(ph[0][0]) * s.spb
                e = s.warp(b + d) * s.spb - s.warp(ph[0][0]) * s.spb
                v = 0.80 + 0.10 * (b % 1 == 0) + 0.010 * (m - 74) + s.rng.normal(0, 0.03)
                seq.append((max(0, t + (s.rng.normal(0, 0.006) if t else 0)), (e - t) * legato, m, float(np.clip(v, .5, 1.1))))
            s.add(name, t0, mono_line(seq, s.spb, amp_sets, s.rng, **kw), g, pan)

    # -- processing on buses, all circular --
    def eq(s, name, fn):
        s.bus[name] = cfilt(s.bus[name], fn)

    def duck(s, name, depth=0.5, rel=0.11):
        t = np.arange(s.N) / SR
        g = np.ones(s.N)
        for k, v in s.kicks:
            dt = (t - k + 0.006) % s.L
            g *= 1 - depth * v * np.minimum(1, dt / 0.006) * np.exp(-dt / rel)
        s.bus[name] = s.bus[name] * g

    def echo(s, src, dst, beats, fb=0.5, lo=350, hi=2600, pingpong=True, g=1.0):
        """Tape echo; the geometric series is solved in one step, so it already circulates."""
        x = np.fft.rfft(s.bus[src])
        f = f_axis(s.N)
        G = fb * np.exp(-1j * TAU * f * beats * s.spb) * hp(f, lo, 0.6) * lp(f, hi, 0.6)
        if pingpong:
            m = x.mean(0)
            y = np.stack([m * G / (1 - G * G), m * G * G / (1 - G * G)]) / fb
        else:
            y = x * G / (1 - G) / fb
        y = np.fft.irfft(y, s.N) * g
        s.bus[dst] = s.bus.get(dst, 0) + y


_IR = {}


def room_ir(kind="shop"):
    """The shop: short, woody, dark. 'hall' for the two ambient records, 'plate' between."""
    if kind in _IR:
        return _IR[kind]
    rt, pre, dark = dict(shop=(0.62, 0.008, 1.0), plate=(1.5, 0.018, 0.9), hall=(4.2, 0.03, 0.75))[kind]
    r = np.random.default_rng(77)
    n = int((rt * 1.35 + pre) * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    edges = [120, 300, 700, 1500, 3200, 6500, 11000]
    k = [1.15, 1.1, 1.0, 0.85, 0.62, 0.42]
    for (lo, hi), kk in zip(zip(edges, edges[1:]), k):
        nz = filt(r.standard_normal((2, n)), lambda f: hp(f, lo) * lp(f, hi), 0)[:, :n]
        out += nz * np.exp(-6.9 * t / (rt * kk)) * kk ** (2 - dark)
    out *= np.minimum(1, t / 0.012)
    d = int(pre * SR)
    ir = np.zeros((2, n + d))
    ir[:, d:] = out
    for dt, g, p in ((0.007, .5, -.6), (0.0113, .42, .7), (0.0171, .33, -.3), (0.0237, .26, .4)):
        i = int(dt * SR)
        ir[0, i] += g * np.cos((p + 1) * np.pi / 4) * 12
        ir[1, i] += g * np.sin((p + 1) * np.pi / 4) * 12
    m = 1 << int(np.ceil(np.log2(ir.shape[1])))
    h, f = np.abs(np.fft.rfft(ir, m)) ** 2, f_axis(m)
    ir /= np.sqrt(h[:, (f > 300) & (f < 2500)].mean(1, keepdims=True))   # 0 dB gain in the mids
    _IR[kind] = ir
    return ir


def reverb(x, kind):
    n = x.shape[1]
    ir = room_ir(kind)
    return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir, n), n)


# ---------- loudness ----------
def k_weight(x):
    f = f_axis(x.shape[-1])
    # BS.1770: high shelf +4 dB around 1.7 kHz, high-pass 38 Hz
    w = f / 1681.97
    sh = (1.584864701130855 * -w * w + 1j * w * 1.584864701130855 ** 0.4996667741545416 / 0.7071752369554196 + 1) / (1 - w * w + 1j * w / 0.7071752369554196)
    return np.fft.irfft(np.fft.rfft(x) * sh * hp(f, 38.13547, 0.5003270), x.shape[-1])


def lufs(x, gate=True):
    y = np.atleast_2d(k_weight(x)) ** 2
    if x.ndim == 1:
        y = np.concatenate([y, y])
    p = y.sum(0)
    if not gate:
        return -0.691 + 10 * np.log10(p.mean() + 1e-12)
    h = int(0.1 * SR)
    b = p[:p.size // h * h].reshape(-1, h).mean(1)
    b = np.concatenate([b, b[:3]])
    b = (b[:-3] + b[1:-2] + b[2:-1] + b[3:]) / 4
    b = b[b > 10 ** ((-70 + .691) / 10)]
    if not b.size:
        return -99.0
    b = b[b > b.mean() * 0.1]
    return -0.691 + 10 * np.log10(b.mean())


def up2(x):
    n = x.shape[-1]
    X = np.fft.rfft(x)
    Y = np.zeros(X.shape[:-1] + (n + 1,), complex)
    Y[..., :X.shape[-1]] = X
    return np.fft.irfft(Y, 2 * n) * 2


def down2(y):
    n = y.shape[-1] // 2
    Y = np.fft.rfft(y)[..., :n // 2 + 1]
    return np.fft.irfft(Y, n) / 2


def limiter(x, ceil_db, look=0.004):
    """Circular look-ahead limiter on the 4x-oversampled peak."""
    c = 10 ** (ceil_db / 20)
    pk = np.abs(up2(up2(x))).max(0).reshape(-1, 4).max(1)
    g = np.minimum(1, c / np.maximum(pk, 1e-9))
    if g.min() >= 1:
        return x, 0.0
    w = int(look * SR)
    s = 1
    while s < 2 * w:
        g = np.minimum(g, np.roll(g, -s))
        s *= 2
    g = np.roll(g, s // 2)
    win = np.hanning(w) / np.hanning(w).sum()
    g = np.fft.irfft(np.fft.rfft(g) * np.fft.rfft(win, g.size), g.size)
    g = np.roll(g, -w // 2)
    return x * g, 20 * np.log10(g.min())


def tape(x, L, drive=0.25, wow_ms=0.25, top=15000):
    """Gentle saturation plus wow whose cycles fit the loop, at 2x rate."""
    y = up2(x)
    n = y.shape[1]
    t = np.arange(n) / n
    c = max(1, round(0.55 * L))
    c2 = max(1, round(3.1 * L))
    d = wow_ms * 1e-3 * 2 * SR * (np.sin(TAU * c * t) + 0.10 * np.sin(TAU * c2 * t + 1))
    p = np.arange(n) + d
    i = np.floor(p).astype(np.int64)
    fr = p - i
    a, b, e, h = (y[:, (i + k) % n] for k in (-1, 0, 1, 2))
    y = b + 0.5 * fr * (e - a + fr * (2 * a - 5 * b + 4 * e - h + fr * (3 * (b - e) + h - a)))
    if drive:
        rms = np.sqrt((y ** 2).mean())
        k = drive / (rms * 2.2)
        y = np.tanh(k * y) / k
    return cfilt(down2(y), lambda f: lp(f, top) * peak(f, 75, 0.8, 0.8) * hp(f, 24))


def mix(s, levels, sends, room="shop", drive=0.25, target=-18.0, ceil=-2.6, eq=None, wow=0.25, wet_eq=None):
    """levels: loudness of every bus relative to the others (LU). sends: reverb send per bus (dB)."""
    out = np.zeros((2, s.N))
    wet = np.zeros((2, s.N))
    s.stems = {}
    for k, b in s.bus.items():
        g = 10 ** ((levels[k] - lufs(b)) / 20)
        b = b * g
        s.stems[k] = b
        out += b
        if sends.get(k) is not None:
            wet += b * 10 ** (sends[k] / 20)
    w = reverb(wet, room)
    w = cfilt(w, lambda f: hp(f, 180) * (wet_eq(f) if wet_eq else 1))
    s.stems["_room"] = w
    out = out + w
    if eq:
        out = cfilt(out, eq)
    out = tape(out, s.L, drive, wow)
    red = 0
    for _ in range(3):
        out = out * 10 ** ((target - lufs(out)) / 20)
        out, r = limiter(out, ceil)
        red = min(red, r)
    s.limit_db = red
    return out
