"""Do the things customers talk about really exist in the mix?  python features.py"""
import json, sys
import numpy as np
from build import IDS, OUT, TMP
from check import decode
from synth import SR, hz

LEAD = dict(yunagi="flute", mirror="strings", kasa="piano", danchi="brass", amadare="melodica", hoshikuzu="lead", kujira="box", reizoko="tone")


def load(i):
    z = np.load(TMP / f"{i}_stems.npz")
    return {k: z[k].astype(float) for k in z.files}, json.loads((TMP / f"{i}.json").read_text())


def lead_report(i):
    st, me = load(i)
    ld = st[LEAD[i]]
    rest = sum(v for k, v in st.items() if k != LEAD[i])
    spb = 60 / me["info"]["bpm"]
    r, off = [], []
    for b, d, m in me["mel"]:
        a = int((b + 0.05) * spb * SR); n = int(max(0.12, min(d * 0.8, 1.2) * spb) * SR)
        if a + n > ld.size: continue
        w = np.hanning(n); Z = 4 * n
        L, R = (np.abs(np.fft.rfft(x[a:a + n] * w, Z)) for x in (ld, rest))
        f = np.fft.rfftfreq(Z, 1 / SR); f0 = hz(m)
        q = (f > f0 * 0.8) & (f < f0 * 3.3)
        r.append(10 * np.log10((L[q] ** 2).sum() / (R[q] ** 2).sum()))
        z = (f > f0 * 0.95) & (f < f0 * 1.05)
        off.append(1200 * np.log2(f[z][L[z].argmax()] / f0))
    r = np.array(r)
    print(f"{i:10s} {LEAD[i]:9s} notes {len(r):3d}  level over everything else in its own range f0..3.3f0: median {np.median(r):5.1f} dB, worst 10% {np.percentile(r, 10):5.1f} dB;"
          f"  tuning median |{np.median(np.abs(off)):.0f}| max {np.max(np.abs(off)):.0f} cents")


def beat_profile(i, lo, hi, bars=1, div=16):
    me = json.loads((TMP / f"{i}.json").read_text())["info"]
    x = decode(OUT / f"{i}.m4a").mean(0)[int(me["beat0"] * SR):][:int((me["loopEnd"] - me["loopStart"]) * SR)]
    X = np.fft.rfft(x); f = np.fft.rfftfreq(x.size, 1 / SR); X[(f < lo) | (f > hi)] = 0
    e = np.fft.irfft(X, x.size) ** 2
    bl = x.size / me["bars"]
    st = bl / div
    p = np.zeros(div)
    for b in range(me["bars"]):
        for s in range(div):
            a = int(b * bl + s * st); p[s] += e[a:a + int(0.05 * SR)].mean()
    p = 10 * np.log10(p + 1e-12)
    return p - p.max()


if __name__ == "__main__":
    for i in IDS:
        lead_report(i)
    show = lambda t, p: print(f"{t:58s}" + " ".join(f"{v:4.0f}" for v in p))
    show("mirror 40-120 Hz per 16th (kick on 1 5 9 13)", beat_profile("mirror", 40, 120))
    show("mirror 7-14 kHz per 16th (open hat on 3 7 11 15)", beat_profile("mirror", 7000, 14000))
    show("amadare 700-6000 Hz per 16th (drop 5 13, skank 3 7 11 15)", beat_profile("amadare", 700, 6000))
    show("kasa 1.5-7 kHz per 8th of 3/4", beat_profile("kasa", 1500, 7000, div=6))
    show("yunagi 5-12 kHz per 8th", beat_profile("yunagi", 5000, 12000, div=8))
    show("danchi 150-4000 Hz snare/clav per 16th", beat_profile("danchi", 150, 4000))
    st, me = load("amadare")
    x = sum(st.values()); P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(x.size, 1 / SR)
    print("amadare energy below 90 Hz: %.0f %%; drips+echo vs skank+organ: %.1f dB" % (100 * P[f < 90].sum() / P.sum(),
          10 * np.log10(((st["drip"] + st["drip_echo"]) ** 2).mean() / ((st["skank"] + st["organ"]) ** 2).mean())))
