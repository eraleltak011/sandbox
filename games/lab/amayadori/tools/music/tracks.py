"""The eight records. Each function composes, renders and mixes one seamless loop."""
from synth import *


def chords(s, table_, names, beats=None):
    """names: 'A B/2 C/2 | ...' one bar per '|'; fills s.chords [(beat, dur, name, voicing, bass)]"""
    for i, bar in enumerate(names.split("|")):
        toks = bar.split()
        pos = 0
        for t in toks:
            n, _, d = t.partition(":")
            d = float(d) if d else s.bpb / len(toks)
            v, b = table_[n]
            s.chords.append((i * s.bpb + pos, d, n, v, b))
            pos += d
        assert abs(pos - s.bpb) < 1e-6, bar
    assert len(names.split("|")) == s.bars


def at(s, beat):
    beat %= s.bars * s.bpb
    return next(c for c in reversed(s.chords) if c[0] <= beat + 1e-6)


# ------------------------------------------------------------------ 1
def yunagi():
    s = Song("yunagi", 124, 24, 4, 101)
    T = {
        "Dmaj9": ((54, 57, 61, 64), 38), "Bm9": ((50, 57, 61, 66), 35), "Em9": ((55, 59, 62, 66), 40),
        "A13": ((55, 59, 61, 66), 33), "F#m7": ((52, 57, 61, 66), 42), "B7b9": ((51, 57, 60, 66), 35),
        "Gm6": ((55, 58, 62, 64), 43), "A13b9": ((55, 58, 61, 66), 33), "Gmaj9": ((54, 59, 62, 69), 43),
        "Gm69": ((52, 58, 62, 69), 43), "F#m9": ((52, 57, 61, 68), 42), "B9b13": ((51, 57, 61, 67), 35),
        "Em9b": ((50, 55, 59, 66), 40), "A9sus": ((50, 55, 59, 64), 33), "Fo7": ((53, 59, 62, 68), 41),
    }
    chords(s, T, "Dmaj9|Bm9|Em9|A13|F#m7|B7b9|Em9|Gm6 A13b9|"
                 "Gmaj9|Gm69|F#m9|B9b13|Em9b|A9sus|Dmaj9|A13b9|"
                 "Dmaj9|Bm9|Em9|A13|F#m7|Fo7|Em9|A13b9")
    mel = s.melody(
        "F#5/1.5 E5/1 C#5/1.5 | D5/.5 C#5/.5 B4/1 F#5/2 | r/.5 G5/1 F#5/1 D5/1.5 | E5/1 F#5/.5 E5/.5 B4/2 |"
        "C#5/1.5 E5/1 A5/1.5 | A5/.5 G5/.5 F#5/1 D#5/1 r/1 | E5/1.5 G5/1 B5/1.5 | Bb5/1 A5/.5 G5/.5 F#5/1 r/1 |"
        "A5/1.5 F#5/.5 D5/2 | A5/1.5 E5/.5 D5/1 Bb4/1 | C#5/1.5 E5/.5 G#5/2 | G5/1.5 D#5/.5 C#5/1 A4/1 |"
        "B4/.5 D5/.5 F#5/1 G5/2 | E5/.5 F#5/.5 D5/1 E5/2 | E5/.5 F#5/2.5 r/1 | C#5/.5 E5/.5 G5/1 Bb5/1 C#6/1 |"
        "D6/1.5 C#6/1 A5/1.5 | B5/.5 A5/.5 F#5/1 D5/2 | r/.5 G5/1 F#5/1 D5/1.5 | E5/1 F#5/.5 E5/.5 B4/2 |"
        "C#5/1.5 E5/1 A5/1.5 | G#5/1.5 F5/.5 D5/1 B4/1 | E5/1.5 D5/.5 F#5/2 | E5/1 r/3")
    s.sing("flute", mel, FLUTE, glide=0.028, vib=(5.0, 15, 0.26), breath=0.16, breath_hz=2900, legato=0.97, pan=0.08)

    # guitar: thumb plus three fingers; the last hit of a bar already belongs to the next chord
    pats = [[0, 1, 2.5, 3.5], [1, 2, 3.5], [0, 1.5, 2.5, 3.5], [1, 1.5, 3, 3.5]]
    order = [0, 1, 0, 1, 2, 1, 0, 2, 0, 1, 0, 1, 2, 1, 0, 3, 0, 1, 2, 1, 0, 1, 2, 3]
    for bar, o in enumerate(order):
        hs = [bar * 4 + h for h in pats[o]]
        nx = [bar * 4 + 4 + pats[order[(bar + 1) % 24]][0]]
        for h, n in zip(hs, hs[1:] + nx):
            push = 0.5 if (h % 4) == 3.5 else 0
            c = at(s, h + push)
            d = min(n - h, 1.6) * (0.92 if n - h > 1 else 0.7)
            v = 0.72 if h % 4 in (0, 1.5) else 0.6
            for j, m in enumerate(c[3]):
                s.note("guitar", nylon, h, d, m, v * (1 + 0.06 * j), pan=-0.28, human=0.004, g=1 - 0.05 * (3 - j))
    # little guitar answer while the flute breathes at the end
    for b, m in ((93.5, 69), (94, 73), (94.5, 76), (95, 74), (95.5, 70)):
        s.note("guitar", nylon, b, 0.8, m, 0.7, pan=-0.28)

    fifth = {38: 45, 35: 42, 40: 47, 33: 40, 42: 37, 43: 38, 41: 35}
    for bar in range(24):
        a, b2 = at(s, bar * 4), at(s, bar * 4 + 2)
        nxt = at(s, bar * 4 + 4)[4]
        r = a[4]
        s.note("bass", upright, bar * 4, 1.45, r, 0.85, human=0.004)
        s.note("bass", upright, bar * 4 + 1.5, 0.42, fifth[r], 0.5)
        s.note("bass", upright, bar * 4 + 2, 1.35, b2[4] if b2[4] != r else fifth[r], 0.78)
        s.note("bass", upright, bar * 4 + 3.5, 0.42, nxt + (12 if nxt < 36 and bar % 4 == 3 else 0), 0.55)

    for bar in range(24):
        last = bar in (7, 15, 23)
        s.hits("shaker", lambda r: shaker(r), bar, "x-X-x-X-" if bar % 2 else "x-X-x-Xx", div=2, pan=0.42, human=0.004)
        s.hits("shaker", lambda r: shaker(r, 0.06, 8200, 0.012), bar, "....-......-..-.", g=0.6, pan=0.42)
        s.hits("rim", lambda r: rim(r, 1500), bar, ["x..x..x.", "..x..x.."][bar % 2] if not last else "..x.x.xx", div=2, pan=0.2, g=0.8)
        s.hits("kick", lambda r: kick(r, 52, 105, 0.02, 0.10, 0.05), bar, "x..-x..-", div=2, kick_=True)
        if bar >= 8 and bar < 16:
            s.hits("conga", lambda r: conga(r, 205), bar, "......x.......xx" if bar % 2 else "..............x.", pan=-0.5)
            s.hits("conga", lambda r: conga(r, 300, slap=True), bar, "....-.......-...", pan=-0.45)
    s.eq("bass", lambda f: lp(f, 2600) * peak(f, 170, -2, 1))
    s.eq("guitar", lambda f: hp(f, 120) * hishelf(f, 5000, 2))
    s.duck("bass", 0.25)
    lv = dict(flute=-20, guitar=-21.5, bass=-22.5, shaker=-29.5, rim=-31, kick=-30, conga=-32)
    sd = dict(flute=-10, guitar=-12, bass=-26, shaker=-14, rim=-9, kick=None, conga=-9)
    return s, mix(s, lv, sd, "plate", 0.22, eq=lambda f: hishelf(f, 4500, 3.5))


# ------------------------------------------------------------------ 6
def amadare():
    s = Song("amadare", 72, 12, 4, 606)
    U = 3   # written in A minor, sounds in C minor
    T = {"Am7": ((57, 60, 64, 67), 33), "Dm7": ((57, 60, 62, 65), 26), "Em7": ((55, 59, 62, 64), 28),
         "G": ((55, 59, 62, 67), 31), "F": ((57, 60, 64, 65), 29)}
    T = {k: (tuple(m + U for m in v), b + U) for k, (v, b) in T.items()}
    chords(s, T, "Am7|Am7|Dm7|Em7:2 G:2|Am7|Am7|Dm7|Em7|F|G|Dm7|Em7")

    # sub bass, 16 steps a bar
    A1, B1, C2, D1, E1, F1, G1, D2, E2 = 33, 35, 36, 26, 28, 29, 31, 38, 40
    lines = {
        0: [(0, 3, A1), (3, 2, A1), (6, 2, E1), (8, 2, G1), (11, 4, A1)],
        1: [(2, 2, C2), (4, 2, B1), (6, 1, G1), (8, 5, A1), (14, 2, G1)],
        2: [(0, 3, D1), (3, 2, D1), (6, 2, F1), (8, 2, A1), (11, 4, D1)],
        3: [(0, 3, E1), (4, 2, G1), (6, 2, B1), (8, 3, G1), (12, 1, G1), (14, 2, G1)],
        4: [(0, 3, A1), (3, 2, A1), (6, 2, E1), (8, 2, G1), (11, 4, A1)],
        5: [(2, 2, E2), (4, 2, C2), (6, 2, A1), (10, 4, A1), (14, 2, C2)],
        6: [(0, 3, D2), (4, 2, C2), (6, 2, A1), (8, 5, D1), (14, 1, F1)],
        7: [(0, 3, E1), (3, 2, E1), (6, 2, G1), (8, 5, E1), (14, 1, E1)],
        8: [(0, 3, F1), (3, 2, F1), (6, 2, A1), (8, 2, C2), (11, 4, F1)],
        9: [(0, 3, G1), (3, 2, G1), (6, 2, B1), (8, 2, D2), (11, 4, G1)],
        10: [(0, 3, D1), (4, 2, F1), (6, 2, A1), (8, 6, D1)],
        11: [(0, 7, E1), (8, 2, E1), (10, 2, G1), (12, 3, B1)],
    }

    def sub(m, vel, dur, rng):
        f = float(hz(m))
        n = int((dur + 0.06) * SR)
        t = np.arange(n) / SR
        ph = f * t + 0.10 * (1 - np.exp(-t / 0.02))
        x = np.sin(TAU * ph) + 0.30 * np.sin(2 * TAU * ph + .4) * np.exp(-t / 0.5) + 0.16 * np.sin(3 * TAU * ph) * np.exp(-t / 0.25)
        x = np.tanh(1.25 * x) + 0.05 * np.sin(5 * TAU * ph) * np.exp(-t / 0.12)
        return x * env(n, 0.012, 1.2, 0.75, dur, 0.06) * vel
    for bar, l in lines.items():
        for st, d, m in l:
            s.note("bass", sub, bar * 4 + st / 4, d / 4 * 0.93, m + U, 0.95 if st == 0 else 0.85, human=0.004, variants=1)

    # drums: the one drop falls on 2 and 4
    kk = lambda r: kick(r, 50, 125, 0.03, 0.17, 0.12)
    rm = lambda r: rim(r, 1250) + np.pad(fade(modes([330, 520], [.5, .3], [30, 40], .1, None)), (0, rim(r, 1250).size))[:rim(r, 1250).size]
    sn = lambda r: snare(r, 205, 0.10, 0.9, 4200)
    for bar in range(12):
        dropout = bar == 5
        s.hits("kick", kk, bar, "....X.......X..." if bar != 11 else "....X...........", kick_=True)
        s.hits("rim", rm, bar, ["....X.......X...", "....X.......X..-", "....X.....-.X...", "....X.......x.x-"][bar % 4])
        s.hits("hat", lambda r: hat(r, dur=0.08), bar, "" if dropout else ["x.-.x.-.x.-.x.-.", "x.-.x.--x.-.x.-x"][bar % 2], pan=0.3, human=0.006)
        if bar in (3, 7, 11):
            s.hits("snare", sn, bar, "..............x." if bar != 11 else "..........x.....", g=0.9)
            s.hits("hat", lambda r: hat(r, True), bar, "..............x.", pan=0.3, g=0.7)
    for b, f in ((31, 150), (31.25, 150), (31.5, 118), (31.75, 92)):
        s.add("snare", s.time(b, .004), tom(s.rng, f), 0.5, 0.2)

    # offbeat skank: choked guitar + organ together, organ bubbles in between
    for bar in range(12):
        for e in range(4):
            b = bar * 4 + e + 0.5
            if bar == 5 and e > 0 or bar == 11 and e > 1:
                continue
            c = at(s, b)
            for j, m in enumerate(c[3]):
                s.note("skank", nylon, b, 0.16, m + (12 if j == 0 else 0), 0.85 if e % 2 else 0.7, pan=-0.35, bright=1.5, pos=0.12, damp=3, body=False)
                s.note("organ", organ, b, 0.17, m, 0.7, pan=0.30)
            if bar >= 8:
                for q in (0.25, 0.75):
                    s.note("organ", organ, bar * 4 + e + q, 0.12, c[3][1], 0.35, pan=0.30)
                    s.note("organ", organ, bar * 4 + e + q, 0.12, c[3][0] - 12, 0.35, pan=0.30)
        if bar in (1, 5, 7, 11):
            c = at(s, bar * 4 + 0.5)
            for m in c[3]:
                s.note("throw", nylon, bar * 4 + (0.5 if bar != 7 else 3.5), 0.2, m + 12, 0.8, bright=1.5, pos=0.12, damp=2.5, body=False)

    # water: single drops, each with its own trail of echoes
    drops = [(0.0, 81, 1), (1.75, 88, .7), (3.25, 84, .6), (4.5, 91, .9), (6.75, 86, .6), (8.0, 86, 1), (10.25, 93, .7),
             (12.75, 88, .8), (14.5, 83, .6), (17.0, 91, .5), (20.75, 81, 1), (21.25, 84, .8), (22.0, 88, .9), (23.5, 93, .7),
             (26.0, 86, .5), (29.75, 88, .8), (32.25, 89, .7), (35.0, 84, .5), (36.25, 91, .7), (39.0, 86, .5),
             (40.5, 89, .7), (43.25, 81, .6), (44.0, 88, 1), (45.0, 83, .9), (46.0, 91, .8), (47.0, 95, .6)]
    for i, (b, m, v) in enumerate(drops):
        s.add("drip", s.time(b, 0.008), drip(s.rng, m + U, v), 1, [-.5, .4, -.1, .6][i % 4])

    mel = s.melody("r/4|r/4|r/4|r/4| r/1 A4/.5 C5/.5 E5/2 | D5/.5 C5/.5 A4/1 r/2 | r/1 F5/.5 E5/.5 D5/2 | B4/1 r/3 |"
                   "C5/1.5 A4/.5 r/2 | B4/1.5 D5/.5 r/2 | r/1 F5/.5 D5/.5 A4/2 | r/4")
    mel = [(b, d, m + U) for b, d, m in mel]
    s.sing("melodica", mel, MELODICA, attack=0.03, release=0.09, vib=(4.6, 9, 0.3), breath=0.03, dip=0.6, glide=0.02, bend_in=0.25, pan=-0.05, legato=0.95)
    s.eq("melodica", lambda f: hp(f, 350) * lp(f, 4200) * peak(f, 1100, 3, 1))
    s.eq("skank", lambda f: hp(f, 380) * peak(f, 2200, 4, 1))
    s.eq("organ", lambda f: hp(f, 260) * lp(f, 3800))
    s.eq("bass", lambda f: lp(f, 900))
    s.eq("kick", lambda f: peak(f, 62, -3, 1) * peak(f, 105, 3, 1.2))
    s.echo("drip", "drip_echo", 0.75, 0.62, 500, 4200)
    s.echo("throw", "throw_echo", 0.75, 0.66, 420, 2300)
    s.echo("melodica", "mel_echo", 0.75, 0.45, 400, 2000)
    s.echo("snare", "snare_echo", 0.75, 0.5, 400, 2600)
    s.duck("bass", 0.35, 0.10)
    lv = dict(bass=-21.5, kick=-25, rim=-25.5, hat=-33.5, snare=-34, skank=-25.5, organ=-27, throw=-32, drip=-23.5,
              drip_echo=-24, throw_echo=-31, melodica=-24, mel_echo=-34, snare_echo=-41)
    sd = dict(kick=-22, rim=-5, hat=-16, snare=-4, skank=-9, organ=-12, throw=-6, drip=-5, drip_echo=-7, throw_echo=-8, melodica=-8, mel_echo=-8, snare_echo=-6)
    return s, mix(s, lv, sd, "plate", 0.3, eq=lambda f: loshelf(f, 90, 2))


# ------------------------------------------------------------------ 2
def mirror():
    s = Song("mirror", 118, 20, 4, 202)
    T = {"Am9": ((60, 64, 67, 71), 33), "Fmaj9": ((57, 60, 64, 67), 29), "G6": ((59, 62, 64, 67), 31),
         "Cmaj9": ((59, 62, 64, 67), 36), "Dm9": ((60, 64, 65, 69), 38), "E7b9": ((56, 62, 65, 71), 28),
         "G13": ((59, 64, 65, 69), 31), "Em7": ((59, 62, 64, 67), 28), "E7sus": ((57, 62, 64, 71), 28)}
    chords(s, T, "Am9|Am9|Fmaj9|G6|Am9|Cmaj9|Dm9|E7b9|Fmaj9|G13|Em7|Am9|Fmaj9|G13|Cmaj9|E7b9|Dm9|Em7|Fmaj9|E7sus:2 E7b9:2")
    mel = s.melody(
        "r/1 E5/.5 G5/.5 A5/1.5 G5/.5 | E5/1 r/3 | r/1 C5/.5 E5/.5 G5/1.5 E5/.5 | D5/1 r/3 |"
        "r/1 E5/.5 G5/.5 B5/1.5 A5/.5 | G5/1 r/1 B5/.5 A5/.5 G5/1 | F5/1.5 E5/.5 D5/1 A5/1 |"
        "G#5/2 B4/.25 C5/.25 D5/.25 E5/.25 F5/.25 G#5/.25 A5/.25 B5/.25 |"
        "C6/3 A5/1 | B5/3 G5/1 | G5/2 B5/2 | C6/1 B5/1 A5/2 | A5/1 C6/1 E6/2 | D6/1.5 B5/.5 G5/2 |"
        "E5/1 G5/1 B5/1 D6/1 | B5/1 G#5/1 F5/1 D5/1 | F5/4 | G5/4 | A5/2 C6/2 |"
        "B5/2 E5/.25 F5/.25 G#5/.25 B5/.25 D6/.25 E6/.25 F6/.25 G#6/.25")
    s.mel += mel
    for b, d, m in mel:
        v = 0.92 if d >= 1 else 0.8
        a = 0.022 if d < 0.4 else 0.05 if d < 1.5 else 0.09
        s.note("strings", strings, b, d * 0.98, m, v, attack=a, release=0.16, cut=4200, human=0.004, variants=1)
        s.note("strings", strings, b, d * 0.98, m - 12, v * 0.8, attack=a, release=0.16, cut=3000, g=0.6, human=0.004, variants=1)
    # stabs answer the line
    for bar in range(20):
        if bar < 8:
            hs = [0] if bar % 2 == 0 else [1.5, 2.25, 3.0]
            if bar == 5: hs = [1.25, 1.5]
            if bar >= 6: hs = [0, 0.75] if bar == 6 else [0]
        elif bar < 16:
            hs = [0, 0.75, 1.5] if bar % 4 == 3 else [0]
        else:
            hs = []
        for h in hs:
            c = at(s, bar * 4 + h)
            for m in c[3]:
                s.note("stab", strings, bar * 4 + h, 0.16, m + 12, 0.95, attack=0.008, release=0.14, cut=5200, decay=0.16, human=0.002, variants=1)
    # electric piano on the off-beats, scratch guitar in sixteenths
    for bar in range(20):
        for h in ([0.5, 1.75, 2.5, 3.5] if bar % 2 else [0.5, 1.5, 2.75, 3.5]):
            for m in at(s, bar * 4 + h)[3]:
                s.note("ep", epiano, bar * 4 + h, 0.3 if bar < 16 else 0.45, m, 0.75, pan=-0.35)
        if bar < 16:
            for i, ch in enumerate(["x-.xx-.x-xx.x-.x", "x-.xx-.x-xx.xx-x"][bar % 2]):
                if ch == ".": continue
                c = at(s, bar * 4 + i / 4)
                for m in c[3][-2:]:
                    s.note("scratch", nylon, bar * 4 + i / 4, 0.10 if ch == "x" else 0.03, m + 12, 0.85 if ch == "x" else 0.45,
                           pan=0.5, bright=1.7, pos=0.1, damp=5, body=False, human=0.003)

    def dbass(m, vel, dur, rng):
        f = float(hz(m)); n = int((dur + 0.03) * SR); t = np.arange(n) / SR
        tabs = [table(saw_amps(f, c, 2, 6000)) for c in (180, 480, 1100)]
        x = morph(f * t, tabs, 2 * vel * (0.35 + 0.65 * np.exp(-t / 0.07))) + 0.3 * np.sin(TAU * f * t)
        return x * env(n, 0.004, 0.25, 0.6, dur, 0.03) * vel
    for bar in range(20):
        for i in range(8):
            c = at(s, bar * 4 + i / 2)
            r = c[4]
            if bar >= 16 and i % 2 == 0 and bar < 19:
                continue
            m = r + 12 * (i % 2)
            if i == 6 and bar % 2 == 1:   # walk into the next root
                nx = at(s, bar * 4 + 4)[4]
                m = nx + (2 if r > nx else -2 if r < nx else 7)
            s.note("bass", dbass, bar * 4 + i / 2, 0.36 if i % 2 else 0.42, m, 0.9 if i % 2 else 0.8, human=0.002, variants=1)
        if bar % 4 == 1 and bar < 16:
            s.note("bass", dbass, bar * 4 + 2.75, 0.2, at(s, bar * 4 + 2.75)[4] + 12, 0.7, human=0.002, variants=1)
    kk = lambda r: kick(r, 52, 170, 0.022, 0.13, 0.35)
    hh = lambda r: hat(r); ho = lambda r: hat(r, True, 0.2); cl = lambda r: clap(r); sn = lambda r: snare(r, 200, 0.10, 0.6, 7000)
    for bar in range(20):
        s.hits("kick", kk, bar, "X...X...X...X...", kick_=True)
        s.hits("clap", cl, bar, "....X.......X...", pan=0.05)
        s.hits("snare", sn, bar, "....X.......X..." if bar not in (7, 15, 19) else "....X..-..-xx.XX")
        s.hits("hat", hh, bar, "x-.-x-.-x-.-x-.-", pan=0.25)
        if bar < 16 or bar == 19:
            s.hits("open", ho, bar, "..X...X...X...X.", pan=0.25, human=0.002)
        s.hits("shaker", lambda r: shaker(r, 0.06, 8000, 0.01), bar, "x-x-x-x-x-x-x-x-", pan=-0.5)
        if bar in (0, 8):
            s.add("crash", s.time(bar * 4), metal(s.rng, 1.8, 2.6, 2800, 13000, 80, 21), 0.6, -0.2)
    s.duck("bass", 0.6, 0.09); s.duck("ep", 0.25, 0.09); s.duck("strings", 0.18, 0.1)
    s.eq("bass", lambda f: peak(f, 58, -2, 1) * peak(f, 900, 3, 1))
    s.eq("scratch", lambda f: hp(f, 500))
    lv = dict(strings=-20.5, stab=-22.5, ep=-25.5, scratch=-30, bass=-22, kick=-22, clap=-28, snare=-29, hat=-34, open=-26.5, shaker=-37, crash=-35)
    sd = dict(strings=-12, stab=-10, ep=-16, scratch=-14, bass=None, kick=-26, clap=-9, snare=-11, hat=-20, open=-18, shaker=-18, crash=-12)
    return s, mix(s, lv, sd, "plate", 0.3, eq=lambda f: hishelf(f, 4500, 4) * loshelf(f, 80, -1.5))


# ------------------------------------------------------------------ 3
def reizoko():
    s = Song("reizoko", 48, 8, 4, 303)
    T = {"Gmaj9": ((55, 62, 66, 69), 31), "C/G": ((55, 60, 64, 71), 31), "Em/G": ((55, 59, 62, 66), 31)}
    chords(s, T, "Gmaj9|Gmaj9|Gmaj9|Em/G|C/G|C/G|Em/G|Gmaj9")
    t = np.arange(s.N) / SR
    L = s.L
    # the refrigerator: mains hum near G, breathing with periods that fit the loop
    hum = np.zeros((2, s.N))
    for k, a in ((1, .55), (2, 1), (3, .34), (4, .30), (5, .08), (6, .13), (8, .05)):
        for side in (0, 1):
            f = round((49.0 * k + (side - .5) * 0.10 * k) * L) / L
            f0 = round(49.0 * k * L) / L
            hum[side] += a * (np.sin(TAU * f0 * t + k * k) + 0.4 * np.sin(TAU * f * t + s.rng.uniform(0, 6))) * (1 + 0.16 * np.sin(TAU * (2 + k % 3) * t / L + k))
    hum *= 0.8 + 0.2 * np.sin(TAU * t / L - 0.8)
    s.bus["hum"] = hum
    air = cfilt(s.rng.standard_normal((2, s.N)), lambda f: bp(f, 420, .5) * lp(f, 1400))
    s.bus["air"] = air * (0.8 + 0.2 * np.sin(TAU * 2 * t / L))
    # chords as slow swells, one every other bar
    for b, ms in ((0, (55, 62, 66)), (8, (57, 62, 69)), (15.5, (55, 60, 64)), (23.5, (55, 59, 66))):
        for m in ms:
            s.note("pad", strings, b, 5.5, m, 0.45, attack=3.2, release=4.2, cut=700, voices=4, human=0.1, variants=1)

    def tone(m, vel, dur, rng):
        x = epiano(m, vel, 6.0, rng, attack=0.16)
        y = modes(np.array([1.0009, 2.0013]) * hz(m), [.5, .12], [0.5, 0.8], x.size / SR, rng)[:x.size]
        return fade(x[:y.size] + y, 0.18, 1.2) * vel
    ev = [(0.5, 74, .8), (3, 71, .5), (6, 78, .7), (9, 69, .7), (12.25, 74, .6), (13, 67, .45),
          (16.5, 76, .8), (19, 71, .55), (22, 67, .6), (25, 78, .6), (26, 74, .5), (29.25, 69, .65), (10.5, 86, .22), (23.5, 83, .2)]
    for i, (b, m, v) in enumerate(ev):
        s.mel.append((b, 2, m))
        s.note("tone", tone, b, 4, m, v, pan=[-.35, .3, 0, .45, -.2][i % 5], human=0.05, variants=1)
    lv = dict(hum=-26, air=-41, pad=-25.5, tone=-21)
    sd = dict(hum=None, air=None, pad=-4, tone=-3)
    return s, mix(s, lv, sd, "hall", 0.12, target=-20.0, wow=0.5, eq=lambda f: lp(f, 7000))


# ------------------------------------------------------------------ 4
def kasa():
    s = Song("kasa", 92, 24, 3, 404)
    s.swing = 0.62
    T = {"Gm9": ((53, 57, 58, 62), 31), "Ebmaj7": ((55, 58, 62), 39), "Cm9": ((51, 55, 58, 62), 36), "D7b9": ((54, 57, 60, 63), 38),
         "Gm/F": ((55, 58, 62), 41), "Em7b5": ((52, 55, 58, 62), 40), "Bbmaj9": ((50, 53, 57, 60), 34), "Bo7": ((50, 53, 56, 59), 35),
         "F13": ((51, 55, 57, 62), 41), "Am7b5": ((51, 55, 57, 60), 33), "D9sus": ((48, 55, 57, 62), 38), "Gm69": ((52, 57, 58, 62), 31)}
    chords(s, T, "Gm9|Ebmaj7|Cm9|D7b9|Gm/F|Em7b5|Ebmaj7|D7b9|Bbmaj9|Bo7|Cm9|F13|Ebmaj7|Am7b5|D9sus|D7b9|"
                 "Gm9|Ebmaj7|Cm9|D7b9|Gm/F|Em7b5|Am7b5:2 D7b9:1|Gm69")
    mel = s.melody(
        "D5/1.5 Bb4/.5 A4/1 | G4/2 Bb4/1 | D5/1 Eb5/.5 D5/.5 C5/1 | F#4/2 A4/1 | Bb4/1.5 A4/.5 G4/1 | Bb4/1 D5/1 G5/1 | F5/1.5 D5/.5 Bb4/1 | C5/1 A4/1.5 r/.5 |"
        "F5/2 D5/1 | Ab5/2 F5/1 | G5/1.5 Eb5/.5 D5/1 | Eb5/1 D5/.5 C5/.5 A4/1 | Bb4/1 D5/1 G5/1 | G5/1 Eb5/1 C5/1 | D5/1.5 C5/.5 G4/1 | A4/1 C5/1 Eb5/1 |"
        "D5/1.5 Bb4/.5 A4/1 | G4/1 Bb4/.5 D5/.5 F5/1 | Eb5/1 D5/.5 C5/.5 G4/1 | A4/2 r/1 | Bb4/1 D5/1 G5/1 | Bb5/1.5 A5/.5 G5/1 | Eb5/1 C5/1 F#4/1 | G4/2 r/1")
    s.mel += mel
    for i, (b, d, m) in enumerate(mel):
        v = 0.78 + 0.012 * (m - 70) + (0.05 if b % 3 == 0 else 0)
        s.note("piano", piano, b + (0.03 if d >= 1 else 0), d * 1.02 + 0.08, m, v, pan=0.12, human=0.012, variants=2)
        bar = int(b // 3)
        if bar in (5, 10, 17, 21) and b % 1 == 0:   # a sixth or third underneath at the peaks
            c = at(s, b)
            und = max((v_ + 12 * o for v_ in c[3] for o in (0, 1) if 3 <= m - v_ - 12 * o <= 9), default=None)
            if und:
                s.note("piano", piano, b + 0.03, d, und, v * 0.65, pan=0.05, human=0.012)
        if (b, m) in ((24.0, 77), (48.0, 74), (63.0, 82)):   # grace notes
            s.note("piano", piano, b - 0.10, 0.12, m - 1, 0.45, pan=0.12, human=0.004)
    for b, m in ((23.5, 74), (59, 66), (59.5, 69), (70, 69), (70.5, 72), (71, 74), (71.5, 78)):
        s.note("piano", piano, b, 0.6, m, 0.5, pan=0.12, human=0.012)
    comp = [[1, 2.5], [1.5], [0, 1.5], [1, 2], [0.5, 2], [1, 2.5], [0, 2], [1.5]]
    for bar in range(24):
        hs = comp[(bar * 5 + bar // 8) % 8]
        for h in hs:
            c = at(s, bar * 3 + h)
            for j, m in enumerate(c[3]):
                s.note("piano", piano, bar * 3 + h + 0.008 * j, 1.1 if h < 2 else 0.6, m, 0.40 + 0.05 * (j == len(c[3]) - 1), pan=-0.15, human=0.006)
    # bass: two-feel in A, walking in B
    walk = {8: (34, 38, 41), 9: (35, 38, 41), 10: (36, 39, 43), 11: (41, 39, 36), 12: (39, 38, 34), 13: (33, 36, 39), 14: (38, 36, 33), 15: (38, 42, 33)}
    for bar in range(24):
        c = at(s, bar * 3)
        nx = at(s, bar * 3 + 3)[4]
        if bar in walk:
            for i, m in enumerate(walk[bar]):
                s.note("bass", upright, bar * 3 + i, 0.94, m, 0.85 - 0.08 * i, human=0.007)
        else:
            s.note("bass", upright, bar * 3, 1.9 if bar % 2 == 0 else 1.4, c[4], 0.88, human=0.007)
            if bar % 4 == 1:
                s.note("bass", upright, bar * 3 + 1.5, 0.45, c[4] + 7 if c[4] < 36 else c[4] - 5, 0.55, human=0.007)
            app = nx + (1 if bar % 3 else -1)
            s.note("bass", upright, bar * 3 + 2, 0.92, at(s, bar * 3 + 2)[4] if bar == 22 else (c[4] + 7 if bar % 4 == 0 and c[4] < 36 else app), 0.7, human=0.007)
    for bar in range(24):
        for bt in range(3):
            s.add("swish", s.time(bar * 3 + bt - 0.12, 0.01), brush(s.rng, 0.52 if bt == 0 else 0.36, 3000 + 500 * (bt == 0), 0.1), 0.8 if bt else 1.0, 0.15 * (-1) ** bt)
        s.hits("tap", lambda r: brush_tap(r), bar, ["..x.x.", "..x..-", "..x.-x", "..x.x-"][bar % 4] if bar % 8 != 7 else "-xx-xx", div=2, pan=0.1, human=0.007)
        s.hits("hat", lambda r: hat(r, dur=0.05), bar, "..x...", div=2, pan=-0.25)
        if 8 <= bar < 16:
            s.hits("ride", lambda r: ride(r), bar, "x.x.xx" if bar % 2 else "x.xxx.", div=2, pan=0.35, human=0.006)
        s.hits("kick", lambda r: kick(r, 55, 95, 0.02, 0.12, 0.03), bar, "-....." if bar % 2 else "x.....", div=2)
    s.eq("piano", lambda f: peak(f, 260, -1.5, 1) * peak(f, 2800, 1.5, 1))
    lv = dict(piano=-19.5, bass=-23.5, swish=-32.5, tap=-32.5, hat=-41, ride=-37, kick=-34)
    sd = dict(piano=-11, bass=-24, swish=-14, tap=-10, hat=-14, ride=-14, kick=-20)
    return s, mix(s, lv, sd, "shop", 0.18, eq=lambda f: hishelf(f, 6000, 1))


# ------------------------------------------------------------------ 5
def danchi():
    s = Song("danchi", 102, 16, 4, 505)
    s.swing = 0.5
    T = {"E7#9": ((56, 62, 67), 28), "A13": ((55, 61, 66), 33), "C9": ((58, 62, 64), 36), "B7#9": ((57, 63, 74), 35)}
    chords(s, T, "E7#9|E7#9|E7#9|A13|E7#9|E7#9|A13|B7#9|C9|C9|A13|A13|C9|B7#9|E7#9|E7#9")
    # clavinet, 16 steps; lower case x = muted scratch
    R = {
        "a": "E3 . x D4 . E4 x . G3 . A3 x Bb3 B3 . D4", "b": "E3 . x D4 . E4 x . G4 . E4 x D4 . B3 x",
        "c": "E3 x . E4 x D4 . B3 . x Bb3 . A3 G3 . x", "d": "A3 . x G4 . F#4 x . E4 . D4 x C4 C#4 . E4",
        "e": "A3 x . A4 x G4 . E4 . x C4 . C#4 E4 . x", "f": "B3 . x A4 . F#4 x . D5 . x A4 . F#4 D#4 .",
        "g": "C4 . x Bb4 . x D5 . x . Bb4 x G4 . E4 x", "h": "C4 x . D5 x Bb4 . x G4 . x E4 . D4 Bb3 x",
        "i": "E3 . . . . . E4 x . D4 . x Bb3 A3 G3 .", "j": "E3 . x D4 . E4 x . G4 G#4 . B4 . D5 . x",
    }
    for bar, k in enumerate("abadacefghdegfij"):
        toks = R[k].split()
        for i, n in enumerate(toks):
            if n == ".": continue
            b = bar * 4 + i / 4
            lay = 0.008 if i % 2 else 0     # sixteenths sit a hair late
            if n == "x":
                prev = next((q for q in reversed(toks[:i]) if len(q) > 1), "E3")
                s.note("clav", clav, b + lay, 0.045, midi(prev), 0.55, mute=True, human=0.003, pan=-0.2)
            else:
                ln = 0.42 if i + 1 < 16 and toks[i + 1] == "." else 0.22
                s.note("clav", clav, b + lay, ln, midi(n), 0.95 if i % 4 == 0 else 0.8, human=0.003, pan=-0.2)

    def fbass(m, vel, dur, rng):
        f = float(hz(m)); n = int((dur + 0.03) * SR); t = np.arange(n) / SR
        tabs = [table(saw_amps(f, c, 2, 5000) * np.abs(np.sin(np.pi * harm(f, 5000) * 0.17) + .1) * 1.6) for c in (160, 420, 1000)]
        x = morph(f * t, tabs, 2 * vel * (0.3 + 0.7 * np.exp(-t / 0.06))) + 0.45 * np.sin(TAU * f * t)
        x[:200] += rng.standard_normal(200)[:x[:200].size] * np.hanning(200) * 0.1
        return np.tanh(x) * env(n, 0.004, 0.35, 0.55, dur, 0.03) * vel
    BL = [[(0, 2, 0), (3, 1, 0), (6, 1, 3), (8, 1, 5), (11, 1, 6), (13, 1, 7), (14, 2, 10)],
          [(0, 2, 0), (3, 1, 12), (6, 2, 10), (10, 1, 7), (11, 2, 0), (14, 1, 10), (15, 1, 12)],
          [(0, 1, 0), (2, 1, 0), (5, 1, 12), (7, 1, 10), (8, 2, 7), (11, 1, 5), (12, 1, 3), (14, 1, 0)],
          [(0, 3, 0), (6, 1, 0), (7, 1, 12), (10, 2, 7), (13, 1, 5), (14, 1, 3)]]
    for bar in range(16):
        r = at(s, bar * 4)[4]
        pat = BL[[0, 1, 0, 2, 0, 1, 3, 2, 3, 1, 0, 2, 3, 2, 3, 1][bar]]
        for st, d, iv in pat:
            iv2 = {3: 4, 10: 10}.get(iv, iv) if r in (33, 36) and iv == 3 else iv
            m = r + iv2 - (12 if r >= 35 and iv >= 10 else 0)
            s.note("bass", fbass, bar * 4 + st / 4, d / 4 * 0.86, m, 0.95 if st == 0 else 0.8, human=0.003, variants=1)

    kk = lambda r: kick(r, 54, 165, 0.02, 0.10, 0.4); sn = lambda r: snare(r, 225, 0.085, 0.75, 7500)
    kp = ["X.....x...xx....", "X..x......xx..-.", "X.....x...x..x..", "X..x..x...x....."]
    sp = ["....X..-.-..X..-", "....X..-.-..X-..", "....X..-....X..-", "....X--..-..X.xx"]
    for bar in range(16):
        brk = bar in (14, 15)
        s.hits("kick", kk, bar, kp[bar % 4] if not brk else ["X.....x.........", "X.x..X..X.X....."][bar - 14], kick_=True)
        s.hits("snare", sn, bar, sp[bar % 4] if bar != 15 else "....X..-x.-x-xXX", human=0.003)
        s.hits("hat", lambda r: hat(r), bar, "X-x-X-x-X-x-X-.-" if bar % 2 else "X-x-X-xxX-x-X-x-", pan=0.3, human=0.003)
        if bar % 2 and not brk:
            s.hits("open", lambda r: hat(r, True, 0.14), bar, "..............x.", pan=0.3)
        if 8 <= bar < 14:
            s.hits("cowbell", lambda r: fade(modes([562, 845, 1410, 2130], [1, .9, .3, .2], [16, 20, 35, 50], .22, r), .001, .05), bar, "x..x..x...x.x..." , pan=0.55, human=0.003)
        if brk:
            s.hits("conga", lambda r: conga(r, 230), bar, "..x..x....x..x.x", pan=-0.5)
    # brass: hits, then cheeky unison answers
    def hit(b, d, ms, v=0.95):
        for m in ms:
            s.note("brass", brass, b, d, m, v, human=0.004, variants=1)
    for bar in (3, 7):
        c = at(s, bar * 4)
        hit(bar * 4 + 2.5, 0.16, [m + 12 for m in c[3]]); hit(bar * 4 + 3.25, 0.2, [m + 12 for m in c[3]])
    hit(1.5, 0.14, (68, 74, 79)); hit(17.5, 0.14, (68, 74, 79))
    mel = s.melody("r/4|r/4|r/4|r/4|r/4|r/4|r/4|r/4| r/2 G4/.25 Bb4/.25 C5/.5 D5/.5 E5/.5 | D5/.75 Bb4/.25 G4/.5 r/2.5 |"
                   " r/2 E4/.25 G4/.25 A4/.5 B4/.5 C#5/.5 | E5/.5 r/.25 C#5/.25 A4/.5 r/2.5 | r/2 G4/.25 Bb4/.25 C5/.5 E5/.5 G5/.5 |"
                   " F#5/.5 r/.25 D5/.25 B4/.5 r/1 A4/.25 B4/.25 D5/.5 D#5/.5 | E5/.5 r/3.5 | r/4")
    s.mel += mel
    for b, d, m in mel:
        for q, g in ((m, 1), (m - 12, .6)):
            s.note("brass", brass, b, d * 0.72, q, 0.9, human=0.003, g=g, variants=1)
    hit(56.0, 0.18, (68, 74, 79)); hit(63.5, 0.14, (68, 74, 79), 0.8)
    s.duck("bass", 0.45, 0.07)
    s.eq("bass", lambda f: peak(f, 55, -2, 1) * peak(f, 800, 3, 1))
    lv = dict(clav=-20.5, bass=-22, kick=-23.5, snare=-24, hat=-34, open=-37, cowbell=-32, conga=-32, brass=-20.5)
    sd = dict(clav=-15, bass=None, kick=-22, snare=-11, hat=-18, open=-18, cowbell=-13, conga=-11, brass=-14)
    return s, mix(s, lv, sd, "shop", 0.4, eq=lambda f: peak(f, 300, -1.5, 1) * peak(f, 1300, 2, .8) * loshelf(f, 75, -2))


# ------------------------------------------------------------------ 7
def hoshikuzu():
    s = Song("hoshikuzu", 132, 20, 4, 707)
    U = 3   # written in C, sounds in E flat
    T = {"Cadd9": ((60, 62, 64, 67), 36), "G/B": ((59, 62, 67, 71), 35), "Am7": ((57, 60, 64, 67), 33), "Fmaj7": ((57, 60, 64, 65), 29),
         "C/E": ((60, 64, 67, 72), 28), "F": ((57, 60, 65, 69), 29), "Dm7": ((57, 60, 62, 65), 38), "G": ((55, 59, 62, 67), 31),
         "Em7": ((59, 62, 64, 67), 28), "Am": ((57, 60, 64, 69), 33), "C": ((60, 64, 67, 72), 36)}
    T = {k: (tuple(m + U for m in v), b + U) for k, (v, b) in T.items()}
    chords(s, T, "Cadd9|G/B|Am7|Fmaj7|C/E|F|Dm7|G|Fmaj7|G|Em7|Am|Dm7|Em7|F|G|Cadd9|G/B|Dm7:2 G:2|C")
    mel = s.melody(
        "E5/.75 G5/.75 C6/1 D6/.5 C6/1 | B5/.75 G5/.75 D5/1 G5/1.5 | C6/.75 B5/.75 A5/1 G5/.5 E5/1 | A5/2.5 r/.5 G5/.5 A5/.5 |"
        "G5/.75 E5/.75 C5/1 E5/.5 G5/1 | A5/.75 C6/.75 F6/1 E6/.5 C6/1 | D6/.75 C6/.75 A5/1 F5/.5 A5/1 | G5/2 B5/.5 D6/.5 r/1 |"
        "C6/1.5 A5/.5 F5/1 A5/1 | B5/1.5 G5/.5 D5/2 | G5/1.5 B5/.5 D6/1 B5/1 | C6/3 r/1 |"
        "F5/.5 A5/.5 D6/1 C6/.5 A5/.5 F5/1 | G5/.5 B5/.5 E6/1 D6/.5 B5/.5 G5/1 | A5/.5 C6/.5 F6/1.5 E6/.5 C6/1 | D6/2 G5/.25 B5/.25 D6/.25 G6/.25 r/1 |"
        "E5/.75 G5/.75 C6/1 D6/.5 C6/1 | B5/.75 G5/.75 D5/1 G5/1.5 | D6/1 C6/.5 A5/.5 B5/1 G5/1 | C6/1.5 r/2.5")
    mel = [(b, d, m + U) for b, d, m in mel]
    k = np.arange(1, 41)
    P = lambda duty: list(np.sin(np.pi * k * duty) / k / (1 + (k / 20) ** 2))
    s.sing("lead", mel, (P(.5), P(.25), P(.25)), attack=0.004, release=0.05, glide=0.005, dip=0.75, vib=(6.2, 22, 0.20), trem=0.0, human=0.002, legato=0.9)
    s.echo("lead", "lead_echo", 0.75, 0.42, 500, 5000)
    # chip arpeggio: sixteenths climbing through the chord, pattern changes per section
    pa = [[0, 1, 2, 3, 5, 3, 2, 1], [0, 2, 4, 5, 4, 2, 3, 1], [5, 4, 3, 2, 1, 2, 3, 4]]

    def blip(m, vel, dur, rng):
        f = float(hz(m)); n = int((dur + 0.02) * SR); t = np.arange(n) / SR
        return read(table(pulse_amps(f, 0.125, 7000)), f * t) * env(n, 0.002, 0.07, 0.15, dur, 0.02) * vel
    for bar in range(20):
        sec = 0 if bar < 8 else 1 if bar < 16 else 2
        for i in range(16):
            c = at(s, bar * 4 + i / 4)
            v = sorted(c[3]); pool = v + [q + 12 for q in v]
            s.note("arp", blip, bar * 4 + i / 4, 0.23, pool[pa[sec][i % 8]] + 12, 0.85 if i % 4 == 0 else 0.6, pan=0.55 * np.sin(TAU * (bar * 16 + i) / 64), human=0.001, variants=1)

    def sbass(m, vel, dur, rng):
        f = float(hz(m)); n = int((dur + 0.03) * SR); t = np.arange(n) / SR
        tabs = [table(saw_amps(f, c, 2, 9000)) for c in (220, 700, 2200)]
        x = morph(f * t, tabs, 2 * (0.2 + 0.75 * np.exp(-t / 0.055))) + morph(f * 1.004 * t + .3, tabs, 2 * (0.2 + 0.6 * np.exp(-t / 0.05)))
        return (0.6 * x + 0.25 * np.sin(TAU * f * t)) * env(n, 0.003, 0.2, 0.65, dur, 0.02) * vel
    for bar in range(20):
        for i in range(8):
            c = at(s, bar * 4 + i / 2)
            if bar in (8, 9):
                if i == 0:
                    s.note("bass", sbass, bar * 4, 3.6, c[4], 0.9, human=0.001, variants=1)
                continue
            o = 12 if i in ((3, 6) if bar % 2 else (3, 7)) else 0
            s.note("bass", sbass, bar * 4 + i / 2, 0.38, c[4] + o, 0.9 if i % 2 == 0 else 0.75, human=0.001, variants=1)
        for cc in {at(s, bar * 4), at(s, bar * 4 + 2)}:
            for m in cc[3]:
                s.note("pad", strings, cc[0], cc[1] * 0.96, m, 0.6, attack=0.10, release=0.4, cut=2400, voices=4, human=0.004, variants=1)
    # bells double the B section line an octave up, plus star glitter
    for b, d, m in mel:
        if 32 <= b < 64 and d >= 1:
            s.note("bell", musicbox, b, 1.2, m + 12, 0.6, pan=0.3, human=0.002)
    for b, m in ((30.5, 91), (30.75, 86), (31, 98), (47, 88), (47.25, 91), (47.5, 96), (47.75, 100), (77.5, 79), (77.75, 84), (78, 88), (78.25, 91), (78.5, 96), (78.75, 91), (79, 88), (79.25, 91), (79.5, 96), (79.75, 103)):
        s.note("bell", musicbox, b, 1.0, m + U, 0.7, pan=-0.3, human=0.002)

    def gsnare(r):
        x = snare(r, 210, 0.16, 0.7, 8000, 0.34)
        n = int(0.17 * SR)
        return fade(x[:n], 0.0005, 0.025)

    def chat(r):   # stepped noise, like an old sound chip
        n = int(0.05 * SR); t = np.arange(n) / SR
        q = np.repeat(np.sign(r.standard_normal(n // 3 + 1)), 3)[:n]
        return fade(filt(q * np.exp(-t / 0.014), lambda f: hp(f, 4500) * lp(f, 13000), 0)[:n], 0.0005, 0.01)
    for bar in range(20):
        fill = bar in (7, 15, 19)
        thin = bar in (8, 9)
        s.hits("kick", lambda r: kick(r, 55, 210, 0.018, 0.10, 0.3), bar, "X..............." if thin else ["X.....x.X.......", "X.....x.X.....x."][bar % 2], kick_=True, human=0.001)
        s.hits("snare", gsnare, bar, ["................", "............x.xX"][bar - 8] if thin else "....X.......X..." if not fill else "....X.......X.xX", human=0.001)
        s.hits("hat", chat, bar, "x.x-x.x-x.x-x.xx" if bar >= 8 else "x.x.x.x.x.x.x.x-", pan=-0.3, human=0.001)
        if fill:
            for j, f in enumerate((220, 175, 140)):
                s.add("tom", s.time(bar * 4 + 2.25 + j * 0.25), tom(s.rng, f, 0.3), 0.8, -0.4 + 0.4 * j)
    s.duck("bass", 0.45, 0.08); s.duck("pad", 0.35, 0.12)
    s.eq("pad", lambda f: hp(f, 250))
    s.eq("arp", lambda f: hp(f, 400))
    lv = dict(lead=-20.5, lead_echo=-32, arp=-27, bass=-22.5, pad=-29, bell=-31, kick=-23.5, snare=-25, hat=-34, tom=-32)
    sd = dict(lead=-13, lead_echo=-12, arp=-14, bass=None, pad=-10, bell=-6, kick=-24, snare=-6, hat=-20, tom=-8)
    return s, mix(s, lv, sd, "shop", 0.25, eq=lambda f: hishelf(f, 5000, 1.5) * peak(f, 250, -2, 1))


# ------------------------------------------------------------------ 8
def kujira():
    s = Song("kujira", 58, 10, 4, 808)
    T = {"Fadd9": ((53, 60, 67, 69), 29), "C/E": ((52, 60, 62, 67), 28), "Dm9": ((53, 57, 60, 64), 38), "Bbmaj9": ((50, 57, 60, 65), 34),
         "Gm9": ((53, 57, 58, 62), 31), "Am7": ((55, 57, 60, 64), 33), "C9sus": ((53, 58, 60, 62), 36), "Bbm6": ((53, 55, 58, 61), 34)}
    chords(s, T, "Fadd9|C/E|Dm9|Bbmaj9|Gm9|Am7|Bbmaj9|C9sus|Bbm6|Fadd9:2 C9sus:2")
    mel = s.melody("A5/1 G5/.5 F5/.5 C6/2 | G5/1 E5/1 C5/2 | F5/1 E5/.5 F5/.5 A5/2 | D5/1 F5/1 C6/2 |"
                   "Bb5/1 A5/.5 G5/.5 D6/2 | C6/1 G5/1 E5/2 | D6/1 C6/.5 Bb5/.5 F5/2 | G5/1 Bb5/1 C6/1 r/1 |"
                   "Db6/1 C6/.5 Bb5/.5 G5/2 | A5/1 F5/1 C5/1 r/1")
    s.mel += mel
    for b, d, m in mel:
        s.note("box", musicbox, b, 2.4, m, 0.85 if b % 1 == 0 else 0.65, pan=0.15, human=0.014)
        if d >= 2:
            c = at(s, b)
            u = max(v + 12 for v in c[3] if v + 12 < m - 2)
            s.note("box", musicbox, b + 0.5, 2.0, u, 0.4, pan=-0.2, human=0.014)
            s.note("box", musicbox, b + 1.0, 2.0, u + 12 if u + 12 != m else u - 0, 0.32, pan=0.35, human=0.014)
    for c in s.chords:
        for j, m in enumerate(c[3]):
            s.note("pad", strings, c[0] - 0.1, c[1] * 0.98, m, 0.55, attack=0.9, release=1.6, cut=1500, voices=5, human=0.02, variants=1)
            s.note("organ", organ, c[0] - 0.05, c[1] * 0.99, m, 0.6, pan=-0.2 + 0.13 * j, bars=(.5, .1, 1, .3, .03, .06, 0, 0), a=0.5, r=0.9, rate=0.9, depth=4, human=0.02, variants=1)

        def low(m, vel, dur, rng):
            f = float(hz(m)); n = int((dur + 0.8) * SR); t = np.arange(n) / SR
            return (np.sin(TAU * f * t) + .45 * np.sin(TAU * 2 * f * t + 1) + .15 * np.sin(TAU * 3 * f * t)) * env(n, 0.35, 3, 0.8, dur, 0.8)
        s.note("low", low, c[0], c[1] * 0.95, c[4] + (12 if c[4] < 34 else 0), 0.9, variants=1)
        s.note("low", low, c[0], c[1] * 0.95, c[4] if c[4] < 34 else c[4] - 0, 0.5, g=0.5, variants=1)

    def whale(a, b_, dur, rng, shape):
        n = int(dur * SR); t = np.arange(n) / n
        curve = {"up": t ** 2.2, "down": 1 - (1 - t) ** 0.6 * 1.0, "arch": np.sin(np.pi * t ** 0.7) ** 1.3}[shape]
        m = a + (b_ - a) * curve + 0.18 * np.sin(TAU * 3.4 * t * dur) * t
        ph = np.cumsum(hz(m)) / SR
        x = np.sin(TAU * ph) + .34 * np.sin(2 * TAU * ph) + .12 * np.sin(3 * TAU * ph) + .06 * np.sin(4 * TAU * ph)
        return x * np.sin(np.pi * np.minimum(1, t * 1.02)) ** 1.4
    for b, a, z, d, sh, p, v in ((2.5, 65, 76, 3.6, "arch", -.6, 1), (11, 79, 67, 4.2, "down", .6, .8), (18.5, 62, 74, 3.4, "up", -.4, .9),
                                 (24.0, 81, 69, 4.6, "down", .5, .8), (30, 67, 78, 3.6, "arch", -.6, .8), (36.5, 77, 60, 4.4, "down", .2, 1)):
        s.add("whale", s.time(b), whale(a, z, d, s.rng, sh), v, p)
    s.eq("low", lambda f: lp(f, 500))
    s.eq("box", lambda f: hishelf(f, 2200, 6))
    t = np.arange(s.N) / s.N
    sea = cfilt(s.rng.standard_normal((2, s.N)), lambda f: bp(f, 500, .4) * lp(f, 1800))
    s.bus["sea"] = sea * (0.45 + 0.45 * np.sin(TAU * 5 * t - 1) ** 2) * (0.7 + .3 * np.sin(TAU * 2 * t))
    lv = dict(box=-20.5, pad=-23, organ=-24.5, low=-25, whale=-25.5, sea=-37)
    sd = dict(box=-7, pad=-10, organ=-12, low=None, whale=-2, sea=None)
    return s, mix(s, lv, sd, "hall", 0.15, wow=0.6)
