"""Empaqueta el busto CC0 (Poly Haven, marble_bust_01) a un binario mínimo.
Uso: python build-bust.py <carpeta con b.gltf y marble_bust_01.bin> <salida>
Después corré build-bust-ao.mjs para sumar la oclusión por vértice."""
import json, sys, numpy as np
from PIL import Image
src, out = sys.argv[1:3]
g = json.load(open(f'{src}/b.gltf')); buf = open(f'{src}/marble_bust_01.bin','rb').read()
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
    t = {5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]; n = {'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
    return np.frombuffer(buf, t, a['count']*n, v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
p = g['meshes'][0]['primitives'][0]; A = p['attributes']
pos, nor, uv, idx = acc(A['POSITION']), acc(A['NORMAL']), acc(A['TEXCOORD_0']), acc(p['indices'])
c = (pos.max(0)+pos.min(0))/2; s = (pos.max(0)-pos.min(0)).max()/2
q = np.round((pos-c)/s*32767).astype('<i2')
with open(f'{out}/bust.bin','wb') as f:
    f.write(np.array([len(pos), len(idx)], '<u4').tobytes()); f.write(q.tobytes())
    f.write(np.round(nor*32767).astype('<i2').tobytes()); f.write(np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes()); f.write(idx.astype('<u2').tobytes())
n = Image.open(f'{src}/textures/n.jpg').convert('RGB').resize((1024,1024), Image.LANCZOS)
n.save(f'{out}/bust-normal.webp', quality=86)
print(len(pos), len(idx), c, s)
