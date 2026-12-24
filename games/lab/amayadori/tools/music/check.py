"""Measure the delivered m4a files (decoded), not the masters.  python check.py [id ...]"""
import json, re, subprocess, sys
import numpy as np
from build import FF, IDS, OUT, TMP
from synth import SR, hz, hp, lufs

BANDS = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]


def decode(path, ch=2):
    r = subprocess.run([FF, "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, "<f4").reshape(-1, ch).T.astype(float)


def r128(path):
    e = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    e = e[e.rfind("Summary"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+|-inf)", e)[1])
    return g("I"), g("LRA"), g("Peak")


def bands(x):
    p = (np.abs(np.fft.rfft(x.mean(0) * np.hanning(x.shape[1]))) ** 2)
    f = np.fft.rfftfreq(x.shape[1], 1 / SR)
    v = np.array([p[(f >= a) & (f < b)].sum() for a, b in BANDS])
    return 10 * np.log10(v / v.sum() + 1e-9)


def seam(x, info):
    s, e = (int(round(info[k] * SR)) for k in ("loopStart", "loopEnd"))
    d = np.abs(np.diff(x[:, s:e], axis=1))
    jump = np.abs(x[:, s] - x[:, e - 1]).max()
    w = 1500
    err = x[:, s - w:s + w] - x[:, e - w:e + w]
    snr = 10 * np.log10((x[:, s - w:s + w] ** 2).mean() / ((err ** 2).mean() + 1e-15))
    # click test: energy above 9 kHz in 64 samples round the splice, against the same spot in the unbroken signal
    def hf(y):
        Y = np.abs(np.fft.rfft(y * np.hanning(64))) ** 2
        return Y[..., 13:].sum() + 1e-9
    spl = np.concatenate([x[:, e - 32:e], x[:, s:s + 32]], 1)
    click = 10 * np.log10(hf(spl) / hf(x[:, s - 32:s + 32]))
    own = np.abs(x[:, s] - x[:, s - 1]).max()
    return jump, own, np.percentile(d, 99), snr, click


def flux(x):
    m = x.mean(0)
    H, n = 441, 1024
    fr = np.lib.stride_tricks.sliding_window_view(m, n)[::H] * np.hanning(n)
    S = np.log1p(100 * np.abs(np.fft.rfft(fr)))
    return np.maximum(0, np.diff(S, axis=0)).mean(1)


def onsets(x):
    f = flux(x)
    k = 9
    pad = np.pad(f, k, mode="edge")
    med = np.median(np.lib.stride_tricks.sliding_window_view(pad, 2 * k + 1), 1)
    pk = (f[1:-1] > f[:-2]) & (f[1:-1] >= f[2:]) & (f[1:-1] > med[1:-1] + 0.05)
    return pk.sum() / (x.shape[1] / SR), f


def clashes(meta):
    """Melody notes a semitone above/below a chord tone, starting on a beat (or held 1.5+ beats)."""
    out = []
    for b, d, m in meta["mel"]:
        c = next(c for c in reversed(meta["chords"]) if c[0] <= b + 1e-6)
        pcs = {v % 12 for v in c[3]} | {c[4] % 12}
        if m % 12 in pcs:
            continue
        near = [v for v in pcs if (m - v) % 12 in (1, 11)]
        if near and (b % 1 == 0 or d >= 1.5):
            out.append(f"bar {int(b // meta['info']['beatsPerBar']) + 1} beat {b % meta['info']['beatsPerBar'] + 1:g} note {m} ({d:g}b) over {c[2]}"
                       + (" [b9 above]" if any((m - v) % 12 == 1 for v in near) else " [below]"))
    return out


def picture(id_, x=None):
    subprocess.run([FF, "-v", "error", "-y", "-i", str(OUT / f"{id_}.m4a"), "-lavfi",
                    "aformat=channel_layouts=mono,showspectrumpic=s=1400x420:scale=log:fscale=log:legend=1:drange=90:start=30:stop=16000", str(TMP / f"{id_}.png")], check=True)


if __name__ == "__main__":
    ids = sys.argv[1:] or IDS
    prof, first = {}, {}
    print("id          bpm     len   LUFS   LRA    TP     DC      corr  on/s  seam jump/unbroken/p99   match  click | " + " ".join(f"{a:>5}" for a, _ in BANDS))
    for i in ids:
        meta = json.loads((TMP / f"{i}.json").read_text())
        inf = meta["info"]
        x = decode(OUT / f"{i}.m4a")
        I, lra, tp = r128(OUT / f"{i}.m4a")
        j, nr, p99, snr, click = seam(x, inf)
        o, _ = onsets(x)
        bd = bands(x)
        prof[i] = bd
        s = int(inf["beat0"] * SR)
        first[i] = bands(x[:, s:s + 3 * SR])
        corr = np.corrcoef(x)[0, 1]
        assert x.shape[1] / SR >= inf["loopEnd"] + 0.09, (x.shape, inf)
        print(f"{i:10s} {inf['bpm']:6.2f} {inf['loopEnd'] - inf['loopStart']:6.2f} {I:6.1f} {lra:5.1f} {tp:6.1f} {np.abs(x.mean(1)).max():8.5f} {corr:5.2f} {o:5.1f}  "
              f"{j:.4f}/{nr:.4f}/{p99:.4f}  {snr:5.1f}dB {click:+5.1f} | " + " ".join(f"{v:5.1f}" for v in bd))
        for c in clashes(meta):
            print("     clash:", c)
        picture(i)
    sfx = json.loads((OUT / "audio.json").read_text())["sfx"]
    for k, v in sfx.items():
        if v.get("loop"):
            x = decode(OUT / v["file"])
            j, nr, p99, snr, click = seam(x, v)
            print(f"loop {k:8s} {v['loopEnd'] - v['loopStart']:6.2f}s seam {j:.4f}/{nr:.4f}/{p99:.4f} match {snr:5.1f}dB click {click:+5.1f}")
        for f in v.get("files", [v["file"]] if "file" in v else []):
            assert (OUT / f).exists(), f
    print("on a phone speaker (nothing below 300 Hz), LUFS: " + "  ".join(
        f"{i} {lufs(np.fft.irfft(np.fft.rfft(y := decode(OUT / (i + '.m4a'))) * hp(np.fft.rfftfreq(y.shape[1], 1 / SR), 300), y.shape[1])):.1f}" for i in ids))
    if len(ids) > 2:
        for nm, P in (("whole", prof), ("first 3 s", first)):
            print(f"\nspectral distance (dB rms over bands), {nm}")
            for a in ids:
                print(f"{a:10s} " + " ".join(f"{np.sqrt(((np.maximum(P[a], -50) - np.maximum(P[b], -50)) ** 2).mean()):5.1f}" for b in ids))
