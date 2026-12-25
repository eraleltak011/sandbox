"""色は「材質×5段（暗→明）」の番号で扱う。画像には番号だけを入れ、色は曲ごとの表で決める。0 は透明。"""
import numpy as np
from PIL import Image
RAMPS=dict(
 # 建物
 wall='0d1620 14242f 1c3440 28454f 3a5a60', wall2='1a1a26 2a2530 42333a 5e4646 7c5c52', floor='17131c 2a1f27 46302f 694838 916748', wood='1b131a 35222a 5a3732 875339 b77a4a',
 wood2='120f18 221a24 3a2a30 57403c 7a5b4a', dark='07090f 0c1119 131b25 1c2733 2a3844', metal='1a2029 303b47 53626e 8296a0 c3d2d3', cream='3a3238 6a5550 a58670 d9bc93 f8e8c4',
 paper='2f3440 585f6a 8d9395 c3c4ba f2eedc', plant='0c1f1f 14352d 1f543c 3a7b4c 71a663', brass='2b1a17 5a3620 946026 cf9a3c f9d982', rust='1f0f17 421a22 74292c a8423a d86d50',
 # 光るもの
 lamp='7a4318 c87c2a f4b548 ffdc85 fff6d2', night='060c1a 0a1630 112548 1b3a63 2f5b85', neon='3a1030 7a1c4c c93a62 ff6f73 ffc2a6', teal='06262e 0b4650 14787a 38b4a2 a4eccb', vu='2a1a10 6a3c14 c07c20 f4c04c fff0b0',
 # 人
 skinA='4a2630 7e4440 b87058 e2a07c f8cda6', skinB='43262c 744a42 a87a64 d2a88c efd3b8', skinC='2c1a22 54302e 844c3c b07454 d8a27c',
 hairK='0a0a14 12131f 1e2233 303a50 52647a', hairS='3c414c 666d76 959c9f c6cac4 f3f2e6', hairB='1c1018 34192a 54282c 7c4234 a96a48', eye='08070d 08070d 08070d f8f0dc f8f0dc',
 must='38220f 6c4416 a56f1c d9a02e f8cf62', denim='0c1428 16243f 243b5e 3c5d82 6a8fae', tee='3b3f4a 6b6f74 a3a39c d9d5c4 f9f4e2', rainco='4a3a10 8a6c16 cba324 f2cf45 fff094', shorts='141a24 20303a 31504f 4c786c 7aa68c',
 burg='1c0a18 3a1022 631a2e 91293a c04a4c', scarf='0c2a34 14505a 20807e 4fb0a0 a6dcc4', stock='14101a 221a26 352834 4e3d48 6e5a62', navy='080c18 0f1729 18263f 28405f 456484', knit='241c20 443432 6e5548 9a7c62 c4a688',
 black='05050b 0a0a13 12131f 1d2030 343a4e', cat='05060c 090b14 10141f 1b2230 33405a',
 # 着替えの枠。絵にはこの3つの番号で焼き、ゲームが好きな材質の番号へ置き換える(色は初めの服と同じ)
 c_top='38220f 6c4416 a56f1c d9a02e f8cf62', c_in='3b3f4a 6b6f74 a3a39c d9d5c4 f9f4e2', c_bot='0c1428 16243f 243b5e 3c5d82 6a8fae',
 # 古着の色
 olive='14180e 2a3018 475028 6f7a3e 9ea663', brick='2a0f12 541c1a 87302a b8503c e08a66', ash='22242c 3e414a 666a72 9498a0 c8ccd0', sand='2e2420 554438 86705a b49a7c dcc6a4',
 # 着替えの枠のつづき(帽子と靴)。番号がずれないよう、新しい材質はいつも末尾に足す
 c_hat='2a0f12 541c1a 87302a b8503c e08a66', c_shoe='3b3f4a 6b6f74 a3a39c d9d5c4 f9f4e2',
 # 雑踏(モブ)の肌と髪の枠。ゲームが skin 系・hair 系の材質へ置き換える
 c_skin='4a2630 7e4440 b87058 e2a07c f8cda6', c_hair='0a0a14 12131f 1e2233 303a50 52647a',
 # Tシャツの縞の枠。無地のときは c_in と同じ色にする
 c_in2='3b3f4a 6b6f74 a3a39c d9d5c4 f9f4e2',
 # コンクリート(三階の服屋)
 conc='262a33 363b45 4a4f59 61666f 7b8087')
NAMES=list(RAMPS); BASE=np.zeros((256,3)); START={n:1+5*i for i,n in enumerate(NAMES)}
for n in NAMES:
    for k,h in enumerate(RAMPS[n].split()): BASE[START[n]+k]=[int(h[j:j+2],16) for j in(0,2,4)]
def view(idx,zoom=1,bg=(28,52,64)):
    a=BASE[idx].copy(); a[idx==0]=bg; im=Image.fromarray(a.astype('u1')); return im.resize((im.width*zoom,im.height*zoom),0)
