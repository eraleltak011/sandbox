"""Poly Haven (CC0) から素材を取得し、ゲーム用に WebP へ変換する。

使い方: python build_assets.py <ダウンロード用キャッシュ> <出力先 assets ディレクトリ>
必要: Pillow
"""
import json, os, shutil, sys, urllib.request
from PIL import Image

cache, out = sys.argv[1], sys.argv[2]
op = urllib.request.build_opener(); op.addheaders = [('User-Agent', 'asset-fetch/1.0')]
urllib.request.install_opener(op)

MODELS = {  # モデル名: 透過マップのキー（無ければ None）
    'wooden_lantern_01': 'glass_opacity', 'wooden_bucket_01': None, 'wooden_bucket_02': None,
    'planter_pot_clay': None, 'potted_plant_02': 'leaves_alpha', 'potted_plant_04': None,
    'concrete_cat_statue': None, 'moss_01': 'Alpha', 'rock_moss_set_01': None, 'fern_02': 'Alpha',
}
TEXTURES = ['grey_stone_path', 'japanese_stone_wall', 'weathered_planks', 'white_plaster_rough_01',
            'grey_roof_tiles', 'hinoki_planks', 'gravel_floor', 'dark_wooden_planks']

def api(asset): return json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{asset}'))
def dl(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path): urllib.request.urlretrieve(url, path)
    return path
def webp(src, dst, quality, alpha=None):
    im = Image.open(src).convert('RGB')
    if alpha:
        im = im.convert('RGBA'); im.putalpha(Image.open(alpha).convert('L').resize(im.size))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'WEBP', quality=quality, method=6)

for name, alpha_key in MODELS.items():
    files = api(name)
    g = files['gltf']['1k']['gltf']
    src_dir = f'{cache}/models/{name}'
    dl(g['url'], f'{src_dir}/{name}.gltf')
    for rel, v in g['include'].items(): dl(v['url'], f'{src_dir}/{rel}')
    alpha = dl(files[alpha_key]['1k']['jpg']['url'], f'{src_dir}/alpha.jpg') if alpha_key else None
    gltf = json.load(open(f'{src_dir}/{name}.gltf'))
    # 透過を使う材質のベースカラー画像に、透過マップを合成する
    alpha_images = set()
    for m in gltf.get('materials', []):
        bc = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        if alpha and m.get('alphaMode') in ('MASK', 'BLEND') and bc:
            alpha_images.add(gltf['textures'][bc['index']]['source'])
    dst_dir = f'{out}/models/{name}'
    os.makedirs(dst_dir, exist_ok=True)
    for i, img in enumerate(gltf['images']):
        new_uri = os.path.splitext(img['uri'])[0] + '.webp'
        q = 90 if 'nor' in img['uri'] else 78
        webp(f"{src_dir}/{img['uri']}", f'{dst_dir}/{new_uri}', q, alpha if i in alpha_images else None)
        img['uri'] = new_uri; img['mimeType'] = 'image/webp'
    for b in gltf['buffers']: shutil.copy(f"{src_dir}/{b['uri']}", f"{dst_dir}/{b['uri']}")
    json.dump(gltf, open(f'{dst_dir}/{name}.gltf', 'w'), separators=(',', ':'))
    print('model', name)

for name in TEXTURES:
    files = api(name)
    for key, short, q in [('Diffuse', 'diff', 80), ('nor_gl', 'nor', 88), ('arm', 'arm', 80)]:
        src = dl(files[key]['1k']['jpg']['url'], f'{cache}/textures/{name}/{short}.jpg')
        webp(src, f'{out}/textures/{name}/{short}.webp', q)
    print('texture', name)

os.makedirs(f'{out}/hdri', exist_ok=True)

# ---------- 空（背景用）----------
# 4k の HDRI から地平線より上を切り出し、トーンマップして JPEG にする。
# 照明用には 1k の HDR をそのまま使う。太陽の位置は sky.json に書き出す。
try:
    import cv2, numpy as np
except ImportError:
    cv2 = None
SKIES = {'belfast_sunset_puresky': 'dusk', 'qwantani_night_puresky': 'night'}
CROP = 0.56  # 画像の上から 56%（地平線の少し下まで）
if cv2 is not None:
    meta = {}
    for name, key in SKIES.items():
        files = api(name)['hdri']
        src4 = dl(files['4k']['hdr']['url'], f'{cache}/hdri/{name}_4k.hdr')
        shutil.copy(dl(files['1k']['hdr']['url'], f'{cache}/hdri/{name}_1k.hdr'), f'{out}/hdri/{name}_1k.hdr')
        img = cv2.imread(src4, cv2.IMREAD_ANYDEPTH | cv2.IMREAD_COLOR).astype(np.float32)
        h, w = img.shape[:2]
        lum = cv2.GaussianBlur(img.mean(axis=2), (0, 0), 6)
        sv, su = np.unravel_index(np.argmax(lum), lum.shape)
        top = img[: int(h * CROP)]
        ref = np.percentile(top.mean(axis=2), 99.5 if key == 'dusk' else 99.9)
        exposure = (1.6 if key == 'dusk' else 2.4) / max(ref, 1e-6)
        x = top * exposure
        if key == 'night':
            # 光害で白んだ空の底を引き、星と天の川を締める
            x = np.maximum(x - np.median(x) * 0.9, 0) * 2.2
        mapped = 1.0 - np.exp(-x)
        srgb = np.where(mapped <= 0.0031308, mapped * 12.92, 1.055 * np.power(mapped, 1 / 2.4) - 0.055)
        out8 = np.clip(srgb * 255 + 0.5, 0, 255).astype(np.uint8)
        os.makedirs(f'{out}/sky', exist_ok=True)
        cv2.imwrite(f'{out}/sky/{key}.jpg', out8, [cv2.IMWRITE_JPEG_QUALITY, 90])
        meta[key] = {'source': name, 'sunU': su / w, 'sunV': sv / h, 'crop': CROP}
        print('sky', key, meta[key])
    json.dump(meta, open(f'{out}/sky/sky.json', 'w'), indent=1)
