"""Render records in parallel and encode them.  python build.py [id ...] [--sfx] [--json]
WAV masters and stems analysis go to $AMAOTO_TMP; m4a and audio.json to assets/audio."""
import json, os, tempfile, subprocess, sys, time, wave
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
os.environ.setdefault("VECLIB_MAXIMUM_THREADS", "2")
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from synth import SR, lufs

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "assets" / "audio"
TMP = Path(os.environ.get("AMAOTO_TMP", os.path.join(tempfile.gettempdir(), "amaoto")))
FF = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
IDS = ["yunagi", "mirror", "reizoko", "kasa", "danchi", "amadare", "hoshikuzu", "kujira"]
PAD = 0.15


def write_wav(path, x):
    x = np.atleast_2d(x)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[0]); w.setsampwidth(2); w.setframerate(SR)
        r = np.random.default_rng(1).triangular(-1, 0, 1, x.shape)
        w.writeframes((np.clip(x * 32767 + r, -32768, 32767)).round().astype("<i2").T.tobytes())


def encode(wav, m4a, kbps):
    subprocess.run([FF, "-v", "error", "-y", "-i", str(wav), "-c:a", "aac_at", "-b:a", f"{kbps}k", "-movflags", "+faststart",
                    "-map_metadata", "-1", str(m4a)], check=True)


def pad_loop(x):
    n = int(round(PAD * SR))
    return np.concatenate([x[..., -n:], x, x[..., :n]], -1), n


def best_splice(m4a, s, n):
    """The decoded loop repeats inside its padding, give or take codec noise. Slide both loop
    points together (up to 0.05 s) to where the two sides agree best."""
    r = subprocess.run([FF, "-v", "error", "-i", str(m4a), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, "<f4").reshape(-1, 2).T.astype(float)
    w, h = int(0.05 * SR), 24
    a, b = x[:, s - w - h:s + w + h], x[:, s + n - w - h:s + n + w + h]
    d = ((a - b) ** 2).sum(0)
    near = np.convolve(d, np.hanning(2 * h + 1), "valid") / h
    cost = near + 4 * (d[h - 1:-h - 1] + d[h:-h])
    return s - w + int(cost[1:-1].argmin()) + 1


def one(id_):
    import tracks
    t0 = time.time()
    s, x = getattr(tracks, id_)()
    p, n = pad_loop(x)
    write_wav(TMP / f"{id_}.wav", p)
    write_wav(TMP / f"{id_}_loop.wav", x)
    encode(TMP / f"{id_}.wav", OUT / f"{id_}.m4a", 112)
    k0 = best_splice(OUT / f"{id_}.m4a", n, s.N)
    stems = {k: round(float(lufs(v)), 1) for k, v in s.stems.items()}
    np.savez_compressed(TMP / f"{id_}_stems.npz", **{k: v.mean(0).astype("f4")[::1] for k, v in s.stems.items()})
    info = dict(file=f"{id_}.m4a", bpm=round(s.bpm, 5), beat0=round(n / SR, 6), beatsPerBar=s.bpb, bars=s.bars,
                loopStart=round(k0 / SR, 6), loopEnd=round((k0 + s.N) / SR, 6))
    meta = dict(info=info, stems=stems, limit=float(s.limit_db), N=s.N, mel=[(float(a), float(b), int(c)) for a, b, c in s.mel],
                chords=[(float(c[0]), float(c[1]), c[2], [int(v) for v in c[3]], int(c[4])) for c in s.chords])
    (TMP / f"{id_}.json").write_text(json.dumps(meta))
    return id_, time.time() - t0, stems, float(s.limit_db)


if __name__ == "__main__":
    a = sys.argv[1:]
    ids = [i for i in IDS if i in a] or ([] if a else IDS)
    TMP.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(5) as ex:
        for id_, dt, st, lim in ex.map(one, ids):
            print(f"{id_:10s} {dt:5.1f}s limiter {lim:5.1f} dB  " + " ".join(f"{k}={v}" for k, v in st.items()))
    if not a or "--sfx" in a:
        import sfx
        sfx.build(TMP, OUT, write_wav, encode, pad_loop, best_splice)
    recs = {i: json.loads((TMP / f"{i}.json").read_text())["info"] for i in IDS if (TMP / f"{i}.json").exists()}
    p = TMP / "sfx.json"
    (OUT / "audio.json").write_text(json.dumps(dict(records=recs, sfx=json.loads(p.read_text()) if p.exists() else {}), indent=1))
