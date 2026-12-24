"""Shop sounds and dialogue blips. One-shots are mono WAV (no codec delay), loops are m4a."""
import json
from synth import *

R = lambda k: np.random.default_rng(9000 + k)


def shop(x, send=-16, tail=0.35):
    """Put a dry mono sound in the same room as the records."""
    ir = room_ir("shop").mean(0)
    n = x.size + int(tail * SR)
    m = 1 << int(np.ceil(np.log2(n + ir.size)))
    w = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m) * hp(f_axis(m), 200), m)[:n] * 10 ** (send / 20)
    w[:x.size] += x
    return fade(w, 0.0008, min(0.12, n / SR / 4))


def pops(rng, n, rate, circular=True, big=0.35):
    """Vinyl ticks: sparse, mostly tiny, each a filtered impulse."""
    x = np.zeros(n)
    for _ in range(rng.poisson(rate * n / SR)):
        i = rng.integers(n)
        x[i] += rng.choice([-1, 1]) * min(1, rng.pareto(1.8) * 0.12) * (1 if rng.random() < big else 0.4)
    H = lambda f: lp(f, 5200, 0.9) * hp(f, 500) * peak(f, 2300, 5, 1.2)
    return cfilt(x, H) if circular else filt(x, H, 0)[:n]


def needle(r):
    n = int(0.85 * SR); t = np.arange(n) / SR
    th = np.sin(TAU * (52 * t + 1.1 * (1 - np.exp(-t / 0.02)))) * np.exp(-t / 0.055)
    x = 0.9 * np.pad(fade(th[:int(.35 * SR)], .003, .1), (0, n - int(.35 * SR)))
    for d, g in ((0.0, .5), (0.045, .22), (0.118, .10)):
        k = modes([310, 720, 1340, 2600], [.6, .8, .5, .25], [70, 90, 130, 200], 0.08, r)
        i = int(d * SR); x[i:i + k.size] += k * g
    surf = pops(r, n, 60, False) * 7.0 + filt(r.standard_normal(n), lambda f: bp(f, 2500, .5) * lp(f, 6000), 0)[:n] * 0.04
    x += surf * np.clip((t - 0.03) / 0.08, 0, 1) * np.minimum(1, (0.85 - t) / 0.35)
    return shop(x, -18, 0.05)


def needle_up(r):
    n = int(0.4 * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    a = pops(r, n, 80, False) * 2 * np.exp(-t / 0.05)
    k = modes([420, 980, 1900, 3100], [.6, .7, .4, .2], [80, 110, 150, 210], 0.08, r)
    x += a; x[int(.03 * SR):int(.03 * SR) + k.size] += k * 0.5
    x += np.sin(TAU * 70 * t) * np.exp(-t / 0.03) * 0.25 * np.minimum(1, t / 0.004)
    return shop(x, -16, 0.1)


def crackle(r):
    n = smooth_int(5.4 * SR); t = np.arange(n) / SR      # three turns at 33 1/3 rpm
    x = np.stack([pops(r, n, 16), pops(r, n, 16)]) * 0.5 + pops(r, n, 14)
    for k in range(3):                                      # one scratch that comes round every turn
        for d in (0, 0.004):
            i = int((0.7 + k * 1.8 + d) * SR); y = np.zeros(n); y[i] = 0.35
            x += cfilt(y, lambda f: lp(f, 3800) * hp(f, 500))
    hiss = cfilt(r.standard_normal((2, n)), lambda f: hp(f, 900) * lp1(f, 3500) * lp(f, 9000)) * 0.010
    rum = cfilt(r.standard_normal(n), lambda f: bp(f, 90, .8)) * 0.02 * (1 + .3 * np.sin(TAU * t / 1.8))
    return x + hiss + rum


def flip(i):
    r = R(20 + i); n = int(0.22 * SR); t = np.arange(n) / SR
    c = [2300, 2700, 2000, 2450][i]
    e = np.exp(-((t - 0.035) / 0.018) ** 2) + 0.35 * np.exp(-((t - 0.075 - .008 * i) / 0.012) ** 2)
    x = filt(r.standard_normal(n), lambda f: bp(f, c, .6) * lp(f, 4300) * hp(f, 500), 0)[:n] * e * 0.8
    f = 205 * [1, 1.12, .92, 1.05][i]
    k = modes([f, f * 1.9, f * 3.1, f * 4.6], [1, .6, .35, .15], [55, 70, 95, 130], 0.14, r) * 0.55
    j = int((0.078 + .006 * i) * SR); x[j:j + k.size] += k[:n - j]
    return shop(x, -17, 0.12)


def step(i):
    r = R(40 + i); n = int(0.26 * SR); t = np.arange(n) / SR
    f = 92 * [1, 1.09, .95, 1.04][i]; x = np.zeros(n)
    for d, g, q in ((0.0, 1, 1), (0.062 + .006 * i, .42, 1.35)):
        k = modes(np.array([1, 1.83, 2.9, 4.4, 7.1]) * f * q, [1, .6, .35, .16, .06], [34, 44, 60, 80, 120], 0.17, r)
        nz = filt(r.standard_normal(k.size) * np.exp(-np.arange(k.size) / SR / 0.012), lambda f_: lp(f_, 1100) * hp(f_, 120), 0)[:k.size]
        j = int(d * SR); m = min(n - j, k.size); x[j:j + m] += (fade(k, .004, .03) + .5 * nz)[:m] * g
    return shop(x, -16, 0.15)


def bell(r):
    n = int(1.9 * SR); x = np.zeros(n)
    f = 2093.0
    for d, g in ((0.02, 1), (0.135, .55), (0.235, .72), (0.37, .35), (0.50, .22)):
        k = modes(np.array([1, 1.004, 2.02, 2.71, 3.95, 0.5]) * f * (1 + r.normal(0, .0004)), [1, .7, .35, .28, .12, .10], [3.2, 2.8, 6, 8, 15, 7], 1.35, r)
        j = int(d * SR); m = min(n - j, k.size); x[j:j + m] += fade(k, .001, .3)[:m] * g
    return shop(x, -15, 0.2)


def rain(r):
    n = smooth_int(10.0 * SR); t = np.arange(n) / n
    bed = cfilt(r.standard_normal((2, n)), lambda f: hp(f, 220) * lp1(f, 900) * lp(f, 5200) * peak(f, 600, 3, .7)) * 0.10
    swell = 1 + 0.16 * np.sin(TAU * 2 * t) + 0.10 * np.sin(TAU * 5 * t + 2)
    x = bed * swell
    pat = np.zeros((2, n))                    # patter on the pane
    m = 1500
    i, p, a = r.integers(0, n, m), r.uniform(0, 1, m), np.minimum(1, r.pareto(2.2, m) * .16)
    np.add.at(pat[0], i, a * np.sqrt(1 - p)); np.add.at(pat[1], i, a * np.sqrt(p))
    x += cfilt(pat, lambda f: bp(f, 1900, 1.6) + .8 * bp(f, 3300, 3) + .7 * bp(f, 820, 2)) * 1.6
    for _ in range(26):                       # fat drops running off the frame
        d = drip(r, r.uniform(64, 80), r.uniform(.03, .11)); d2 = pan2(d, r.uniform(-.8, .8)); j = r.integers(n)
        ix = (j + np.arange(d.size)) % n; x[:, ix] += d2
    return x


def formant_voice(f0, dur, rng, forms, a=0.008, rel=0.03, tilt=1.1, top=5200, breath=0.0):
    """f0: array of Hz. forms: list of (freq array or number, bandwidth, gain)."""
    n = f0.size; t = np.arange(n) / SR
    ph = np.cumsum(f0) / SR + rng.uniform()
    x = np.zeros(n)
    for k in range(1, int(top / f0.min()) + 1):
        f = k * f0; g = np.zeros(n)
        for fc, bw, gn in forms:
            g += gn / np.sqrt(1 + ((f - fc) / (bw / 2)) ** 2)
        x += g / k ** tilt * np.sin(TAU * k * ph) * (f < top)
    if breath:
        x += filt(rng.standard_normal(n), lambda f_: bp(f_, 2200, .8), 0)[:n] * breath
    e = np.sin(np.clip(t / a, 0, 1) * np.pi / 2) ** 2 * np.sin(np.clip((dur - t) / rel, 0, 1) * np.pi / 2) ** 2
    return x * e


def cat(r):
    dur = 0.52; n = int(dur * SR); u = np.arange(n) / n
    f0 = np.interp(u, [0, .12, .38, .75, 1], [520, 690, 760, 610, 470]) * (1 + .006 * np.sin(TAU * 7 * u * dur * 2))
    f1 = np.interp(u, [0, .15, .45, .8, 1], [330, 480, 980, 700, 420])
    f2 = np.interp(u, [0, .15, .45, .8, 1], [2500, 2300, 1650, 1150, 850])
    x = formant_voice(f0, dur, r, [(f1, 200, 1), (f2, 260, .75), (3300, 500, .25)], 0.05, 0.16, 0.75, 7000, 0.01)
    return shop(x, -14, 0.25)


def purr(r):
    n = smooth_int(2.8 * SR); t = np.arange(n) / n
    x = np.zeros(n); c = 0.0; k = 70            # 25 pulses a second, uneven
    for j in range(k):
        i = int((j / k + r.normal(0, .0012)) * n) % n
        w = (0.55 + 0.45 * np.sin(TAU * t[i]) ** 2) * (1 + r.normal(0, .12)) * (.75 if t[i] > .5 else 1)
        m = int(0.03 * SR); q = np.arange(m) / SR
        p = (np.sin(TAU * (74 if t[i] < .5 else 66) * q) + .7 * np.sin(TAU * 172 * q + 1) + .4 * np.sin(TAU * 310 * q)) * np.exp(-q / .009) * np.minimum(1, q / .002)
        x[(i + np.arange(m)) % n] += p * w
    air = cfilt(r.standard_normal(n), lambda f: bp(f, 520, .7)) * .05 * (.5 + .5 * np.sin(TAU * t) ** 2)
    return cfilt(x + air, lambda f: lp(f, 900) * hp(f, 50))


def tap(r):
    x = modes([880, 1420, 2350], [1, .4, .15], [75, 110, 170], 0.09, None)
    return shop(fade(x, .0015, .03), -20, .05)


def pick(r):
    n = int(0.42 * SR); x = np.zeros(n)
    for d, m, g in ((0, 81, .7), (0.075, 88, 1)):
        k = modes(np.array([1, 3.93, 9.2]) * hz(m), [1, .16, .04], [13, 34, 70], .32, r)
        j = int(d * SR); x[j:j + k.size] += fade(k, .002, .08)[:n - j] * g
    return shop(x, -15, .15)


def register(r):
    n = int(1.1 * SR); x = np.zeros(n)
    for d in (0, .05):
        k = modes([240, 610, 1500, 2900], [1, .8, .5, .3], [60, 80, 120, 180], .1, r); j = int(d * SR); x[j:j + k.size] += k * .30
    f = 2637.0
    k = modes(np.array([1, 1.003, 2.41, 3.9]) * f, [1, .6, .25, .1], [4.6, 4.0, 11, 20], .95, r); j = int(.09 * SR)
    x[j:j + k.size] += fade(k, .001, .3)[:n - j]
    return shop(x, -15, .2)


def click(r):
    n = int(.12 * SR); x = np.zeros(n)
    for d, g, q in ((0, .55, 1), (.028, 1, 1.18)):
        k = modes(np.array([620, 1750, 3100, 4700]) * q, [.8, 1, .5, .2], [120, 150, 220, 300], .05, r); j = int(d * SR); x[j:j + k.size] += k * g
    return shop(x, -18, .08)


VOWEL = [(800, 1250, 2700), (320, 2250, 3000), (380, 1150, 2500), (500, 1900, 2650), (500, 880, 2600)]   # a i u e o
VOICES = dict(voice_mio=(345, .064, 1.18, 1.15, 4800, .008), voice_saeko=(218, .078, 1.06, 1.35, 3600, .012),
              voice_kuga=(104, .086, .92, 1.05, 2600, .010), voice_me=(172, .070, 1.0, 1.25, 3200, .0))


def voice(id_, i):
    f, dur, size, tilt, top, br = VOICES[id_]
    r = R(100 + 10 * list(VOICES).index(id_) + i)
    n = int(dur * SR); u = np.arange(n) / n
    st = [0, 2.2, -1.8, 1.0, -0.7][i]
    bend = {"voice_mio": [1.2, -.4, 1.0, -.8, .8], "voice_saeko": [-.8, -.5, .4, -1, -.6], "voice_kuga": [-.5, -.7, -.3, -.6, .2], "voice_me": [.3, -.4, .4, -.3, 0]}[id_][i]
    f0 = f * 2 ** ((st * (.7 if id_ == "voice_kuga" else 1) + bend * (u - .5)) / 12)
    v = VOWEL[i]
    x = formant_voice(f0, dur, r, [(v[0] * size, 150, 1), (v[1] * size, 200, .5), (v[2] * size, 320, .18)], .010, .034, tilt, top, br)
    return fade(x, .001, .004)


# loudness each sound should have when played at its gain next to a record at gain 1 (-18 LUFS).
# Loops: integrated. Voices: as a stream of 14 blips a second. Others: loudest 400 ms.
TARGET = dict(needle=-22, needle_up=-27, crackle=-39, flip=-26, step=-29, bell=-23, rain=-33, cat=-23, purr=-32, tap=-29, pick=-26,
              register=-24, click=-28, voice_mio=-26, voice_saeko=-26, voice_kuga=-25, voice_me=-28)
LOOPS = dict(crackle=(crackle, 64), rain=(rain, 96), purr=(purr, 64))


def momentary(x):
    y = np.pad(x, (int(.4 * SR), int(.4 * SR)))
    p = np.cumsum(np.r_[0, k_weight(y) ** 2]); w = int(.4 * SR)
    return -0.691 + 10 * np.log10(((p[w:] - p[:-w]) / w).max())


def build(TMP, OUT, write_wav, encode, pad_loop, best_splice):
    items, rows = {}, []

    def put(id_, xs, kind):
        """Same level for all variations; file peak at -4 dBFS or lower, the rest is `gain`."""
        pk = max(np.abs(up2(up2(x))).max() for x in xs)
        xs = [x * 10 ** (-4 / 20) / pk for x in xs]
        if kind == "voice":
            xs = [x * 10 ** ((-30 - (lufs(np.tile(np.pad(x, (0, int(SR / 14) - x.size)) if x.size < SR / 14 else x[:int(SR / 14)], 40), False))) / 20) for x in xs]
            pk = max(np.abs(up2(x)).max() for x in xs); xs = [x * 10 ** (-4 / 20) / pk for x in xs]
            st = np.zeros(int(SR * 3.2))
            for j in range(42):
                y = xs[j % 5]; a = int(j * SR / 14); st[a:a + y.size] += y
            L = lufs(st[:3 * SR], False)
        else:
            L = lufs(xs[0]) if kind == "loop" else float(np.mean([momentary(x) for x in xs]))
        g = 10 ** ((TARGET[id_] - L) / 20)
        rows.append((id_, len(xs), xs[0].shape[-1] / SR, L, g, 20 * np.log10(g) - 4))
        return xs, round(float(g), 4)

    for id_, (fn, kb) in LOOPS.items():
        x = fn(R(hash_(id_)))
        (x,), g = put(id_, [x], "loop")
        p, n = pad_loop(x)
        write_wav(TMP / f"{id_}.wav", p); encode(TMP / f"{id_}.wav", OUT / f"{id_}.m4a", kb)
        k0 = best_splice(OUT / f"{id_}.m4a", n, x.shape[-1])
        items[id_] = dict(file=f"{id_}.m4a", gain=g, loop=True, loopStart=round(k0 / SR, 6), loopEnd=round((k0 + x.shape[-1]) / SR, 6))
    for id_, fn in (("needle", needle), ("needle_up", needle_up), ("bell", bell), ("cat", cat), ("tap", tap), ("pick", pick), ("register", register), ("click", click)):
        (x,), g = put(id_, [fn(R(hash_(id_)))], "one")
        write_wav(OUT / f"{id_}.wav", x); items[id_] = dict(file=f"{id_}.wav", gain=g)
    for id_, fn in (("flip", flip), ("step", step)):
        xs, g = put(id_, [fn(i) for i in range(4)], "one")
        for i, x in enumerate(xs):
            write_wav(OUT / f"{id_}{i + 1}.wav", x); items[f"{id_}{i + 1}"] = dict(file=f"{id_}{i + 1}.wav", gain=g)
    for id_ in VOICES:
        xs, g = put(id_, [voice(id_, i) for i in range(5)], "voice")
        for i, x in enumerate(xs):
            write_wav(OUT / f"{id_}_{i + 1}.wav", x)
        items[id_] = dict(files=[f"{id_}_{i + 1}.wav" for i in range(5)], gain=g)
    (TMP / "sfx.json").write_text(json.dumps(items))
    print("sfx         n   sec   file LUFS  gain   peak when played")
    for r in rows:
        print(f"{r[0]:11s} {r[1]} {r[2]:6.3f}  {r[3]:6.1f}  {r[4]:6.3f}  {r[5]:6.1f} dBFS")


def hash_(s):
    return sum(ord(c) * (i + 1) for i, c in enumerate(s)) % 1000
