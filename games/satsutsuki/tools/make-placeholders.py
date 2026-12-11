#!/usr/bin/env python3
"""Write simple placeholder PNGs for episode art that has not been drawn yet.

Usage: python3 tools/make-placeholders.py [--force]

Run from games/satsutsuki/. Existing files are kept unless --force is given,
so finished art saved at the same path is never overwritten.
Portraits are transparent silhouettes, backgrounds are tinted gradients.
The list of files and their intended content lives in docs/episode-art-requests.md.
"""
import os, struct, sys, zlib

PORTRAITS = {
    # path: (r, g, b) silhouette color
    'assets/cast/witness/sae.png': (122, 148, 176),
    'assets/cast/witness/fumie.png': (150, 128, 108),
    'assets/cast/witness/kido.png': (92, 104, 96),
    'assets/cast/witness/minato.png': (110, 132, 150),
    'assets/cast/umbrella/numata.png': (96, 108, 128),
    'assets/cast/umbrella/saki.png': (84, 126, 170),
    'assets/cast/umbrella/rio.png': (132, 140, 98),
    'assets/cast/reply/maho.png': (176, 120, 120),
    'assets/cast/reply/natsuki.png': (128, 150, 120),
    'assets/cast/reply/shuichi.png': (112, 106, 136),
}
BACKGROUNDS = {
    # path: (top rgb, bottom rgb)
    'assets/bg/witness/gallery.png': ((58, 84, 104), (196, 186, 160)),
    'assets/bg/witness/reception.png': ((70, 92, 98), (210, 196, 170)),
    'assets/bg/witness/archive.png': ((44, 48, 56), (140, 120, 96)),
    'assets/bg/umbrella/office.png': ((60, 72, 84), (176, 170, 150)),
    'assets/bg/umbrella/rack.png': ((52, 70, 92), (120, 136, 150)),
    'assets/bg/umbrella/waiting.png': ((66, 70, 78), (170, 156, 128)),
    'assets/bg/reply/lobby.png': ((92, 110, 130), (220, 210, 186)),
    'assets/bg/reply/prep.png': ((80, 86, 70), (206, 196, 164)),
    'assets/bg/reply/print.png': ((70, 70, 88), (196, 190, 176)),
}


def png(path, width, height, pixel):
    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            rows.extend(pixel(x, y))
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as out:
        out.write(b'\x89PNG\r\n\x1a\n')
        out.write(chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)))
        out.write(chunk(b'IDAT', zlib.compress(bytes(rows), 9)))
        out.write(chunk(b'IEND', b''))


def portrait(path, color):
    w, h = 384, 512
    cx, head_y, head_r = w / 2, 150, 62
    def inside(x, y):
        if (x - cx) ** 2 + (y - head_y) ** 2 <= head_r ** 2:
            return True
        if 212 <= y <= 250 and abs(x - cx) <= 28:
            return True
        if y > 250:
            half = 70 + (y - 250) * 0.55
            return abs(x - cx) <= min(half, 170)
        return False
    def pixel(x, y):
        if inside(x, y):
            edge = not (inside(x - 3, y) and inside(x + 3, y) and inside(x, y - 3) and inside(x, y + 3))
            return (240, 232, 214, 255) if edge else (*color, 235)
        return (0, 0, 0, 0)
    png(path, w, h, pixel)


def background(path, top, bottom):
    w, h = 480, 320
    def pixel(x, y):
        t = y / (h - 1)
        c = [round(a + (b - a) * t) for a, b in zip(top, bottom)]
        if int(h * 0.62) <= y <= int(h * 0.64):
            c = [min(255, v + 30) for v in c]
        if (x // 40 + y // 40) % 2 == 0:
            c = [max(0, v - 6) for v in c]
        return (*c, 255)
    png(path, w, h, pixel)


def main():
    force = '--force' in sys.argv
    made = 0
    for path, color in PORTRAITS.items():
        if force or not os.path.exists(path):
            portrait(path, color); made += 1
    for path, (top, bottom) in BACKGROUNDS.items():
        if force or not os.path.exists(path):
            background(path, top, bottom); made += 1
    print(f'{made} placeholder(s) written')


if __name__ == '__main__':
    main()
