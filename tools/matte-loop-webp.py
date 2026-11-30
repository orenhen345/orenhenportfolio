"""Clean matte for flat-grey Maya playblasts -> looping animated WebP with alpha.

- alpha from distance to the bg grey (soft ramp t0..t1), 1px erosion, tiny blur
- colour unmixing: remove the grey that bled into semi-transparent edge pixels
- dissolve loop: last `fade` s cross-dissolve (premultiplied) into the first `fade` s,
  so the file ends exactly where it starts
usage: python3 matte.py <id> <out.webp> [fps] [quality] [fade_s] [max_h]
"""
import json, subprocess, sys, os, shutil
import numpy as np
from PIL import Image, ImageFilter

info = json.load(open('/home/claude/rig/info.json'))
id_, out = sys.argv[1], sys.argv[2]
fps = int(sys.argv[3]) if len(sys.argv) > 3 else 24
q = int(sys.argv[4]) if len(sys.argv) > 4 else 80
fade = float(sys.argv[5]) if len(sys.argv) > 5 else 0.6
max_h = int(sys.argv[6]) if len(sys.argv) > 6 else 0
T0, T1 = float(os.environ.get("T0", 6)), float(os.environ.get("T1", 20))  # grey distance: <=T0 transparent, >=T1 opaque

i = info[id_]
src = subprocess.check_output(['bash', '-c', f'ls /mnt/user-data/uploads/{id_}-*.mp4']).decode().strip()
m = 12
x0, y0, x1, y1 = i['bb']
x0, y0 = max(0, x0 - m), max(0, y0 - m)
x1, y1 = min(i['w'], x1 + m), min(i['h'], y1 + m)
w, h = (x1 - x0) // 2 * 2, (y1 - y0) // 2 * 2
bg = np.array(i['bg'], dtype=np.float32)

raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'crop={w}:{h}:{x0}:{y0},fps={fps}',
                               '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
frames = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32)


def matte(c):
    d = np.abs(c - bg).max(axis=2)
    a = np.clip((d - T0) / (T1 - T0), 0, 1)
    # erode 1px (min of 3x3) then soften slightly
    p = np.pad(a, 1, mode='edge')
    a = np.minimum.reduce([p[dy:dy + h, dx:dx + w] for dy in range(3) for dx in range(3)])
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)),
                   np.float32) / 255.0
    # unmix: observed = a*F + (1-a)*bg  ->  F = (observed - (1-a)*bg)/a
    am = np.maximum(a, 1e-3)[..., None]
    f = np.clip((c - (1 - a[..., None]) * bg) / am, 0, 255)
    return f * a[..., None], a  # premultiplied colour, alpha


prem, alph = zip(*(matte(c) for c in frames))
prem, alph = np.stack(prem), np.stack(alph)
n = len(frames)
k = max(1, int(round(fade * fps)))
# output = frames[k : n], with its last k frames dissolved into frames[0:k]
outP, outA = prem[k:].copy(), alph[k:].copy()
L = len(outP)
for j in range(k):
    t = (j + 1) / (k + 1)
    outP[L - k + j] = (1 - t) * prem[n - k + j] + t * prem[j]
    outA[L - k + j] = (1 - t) * alph[n - k + j] + t * alph[j]

tmp = f'/tmp/matte_{id_}'
shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
for j in range(L):
    a = outA[j]
    col = np.where(a[..., None] > 1e-3, outP[j] / np.maximum(a, 1e-3)[..., None], 0)
    rgba = np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    if max_h and h > max_h:
        im = im.resize((round(w * max_h / h) // 2 * 2, max_h), Image.LANCZOS)
    im.save(f'{tmp}/{j:05d}.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', f'{tmp}/%05d.png',
                '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', str(q), '-compression_level', '6',
                '-loop', '0', '-pix_fmt', 'yuva420p', out], check=True)
shutil.rmtree(tmp, ignore_errors=True)
print(id_, f'{w}x{h}', f'{L / fps:.2f}s', f'{os.path.getsize(out) // 1024}KB', out)
