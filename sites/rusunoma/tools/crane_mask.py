# 港の写真から、クレーンだけを抜いた絵を作る。題字をクレーンのうしろに入れるため
import pathlib, numpy as np, cv2
R = pathlib.Path(__file__).resolve().parent.parent / 'src/img'
im = cv2.imread(str(R / 'minato.webp')); h, w = im.shape[:2]; f = im.astype(np.float32)
sky = cv2.GaussianBlur(cv2.morphologyEx(cv2.resize(im, (w // 8, h // 8), interpolation=cv2.INTER_AREA), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)), (0, 0), 6)
sky = cv2.resize(sky, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
b, g, r = cv2.split(f); yellow = (r + g) / 2 - b; lum = f.mean(2); base = sky.mean(2)
a = np.maximum(np.clip((yellow + 2) / 40, 0, 1), np.clip((base - lum - 34) / 45, 0, 1))
a[int(h * .655):] = 1                       # 倉庫から下はそのまま手前
a[:int(h * .05)] = 0
a = cv2.GaussianBlur(a, (0, 0), .6)
out = np.dstack([im, (a * 255).astype(np.uint8)])
out[a < .02] = 0
cv2.imwrite(str(R / 'minato-mae.webp'), out[:int(h * .70)], [cv2.IMWRITE_WEBP_QUALITY, 82]); print(out.shape, (R / 'minato-mae.webp').stat().st_size)
