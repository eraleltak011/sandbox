"""python tools/thumb.py   お手本なしで描いた夜の街角を、ドットを3倍にして thumb.webp にする（先に node tools/build.mjs）"""
import os; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); a=Image.open(R+'/img/gendai_scene_solo.png').convert('RGB'); a.resize((a.width*3,a.height*3),0).save(R+'/thumb.webp',lossless=True,method=6)
