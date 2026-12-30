"""Pega en las capas los recortes hechos con PARCHE=1 (p###_x_y.png) con el borde fundido. Guarda antes el original en <toma>/orig/.
  python pega_parches.py <carpeta de capas> [toma …]"""
import cv2, json, os, re, shutil, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
def pega(d, p, q, B=10):
    i, x, y = [int(v) for v in re.match(r'p(\d+)_(\d+)_(\d+)', p).groups()]; f = d + q[i]['f']; o = d + 'orig/' + q[i]['f']; os.makedirs(d + 'orig', exist_ok=True); os.path.exists(o) or shutil.copy(f, o)
    A = cv2.imread(o, cv2.IMREAD_UNCHANGED).astype(np.float32); P = cv2.imread(d + p, cv2.IMREAD_UNCHANGED).astype(np.float32)
    if 'x' in q[i]: x -= round(q[i]['x'] * q[i]['w']); y -= round(q[i]['y'] * q[i]['h'])
    P = P[:, :, :A.shape[2]] if P.shape[2] >= A.shape[2] else np.dstack([P, np.full(P.shape[:2], 255, np.float32)]); h, w = min(P.shape[0], A.shape[0] - y), min(P.shape[1], A.shape[1] - x); P = P[:h, :w]; R = A[y:y + h, x:x + w]
    m = np.minimum.outer(np.minimum(np.arange(h) + (99 if y == 0 else 0), np.arange(h)[::-1] + (99 if y + h == A.shape[0] else 0)), np.full(w, 1e9)); mx = np.minimum(np.arange(w) + (99 if x == 0 else 0), np.arange(w)[::-1] + (99 if x + w == A.shape[1] else 0)); m = np.clip(np.minimum(m, mx[None]) / B, 0, 1)[:, :, None]
    if A.shape[2] == 4:   # mezcla con alfa premultiplicado
        a, b = R[:, :, 3:] / 255, P[:, :, 3:] / 255; al = a * (1 - m) + b * m; c = (R[:, :, :3] * a * (1 - m) + P[:, :, :3] * b * m) / np.maximum(al, 1e-4); N = np.dstack([c, al * 255])
    else: N = R * (1 - m) + P * m
    A[y:y + h, x:x + w] = N; cv2.imwrite(f, np.clip(A + .5, 0, 255).astype(np.uint8), [1, 96, 16, 3])
    c = 1 - m[:, :, 0]; return float((np.abs(R - P).mean(2) * (c > .5)).sum() / max(1, (c > .5).sum()))
if __name__ == '__main__':
    D = sys.argv[1].rstrip('/') + '/'
    for n in sys.argv[2:] or sorted(os.listdir(D)):
        d = D + n + '/'; L = sorted(p for p in os.listdir(d) if re.match(r'p\d+_', p))
        if not L: continue
        q = json.load(open(d + 'pos.json'))['cuadros']
        with ThreadPoolExecutor(4) as e: r = list(e.map(lambda p: pega(d, p, q), L))
        print(n, len(L), 'de', len(q), '· diferencia en el borde (0-255): media', round(np.mean(r), 2), 'máx', round(max(r), 2))
