"""Montaje de «Salva el bar» 1 con OpenCV: une las capas de Cycles con cámara y profundidad, pone rótulos, subtítulos palabra a palabra y sonido.
  python montaje.py foto t[,t…]      → fotogramas sueltos en $SALVA/ver/
  python montaje.py video salida.mp4 → vídeo completo (4 procesos)      python montaje.py sonido entrada.mp4 salida.mp4"""
import sys, os, json, math, subprocess, re; import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from functools import lru_cache
AQ = os.path.dirname(os.path.abspath(__file__)); S = os.environ.get('SALVA', '/tmp/claude-0/s/395794575478/scratchpad/bar/'); CAP = S + os.environ.get('CAP', 'cap') + '/'
W, H, FPS, FIN = 1080, 1920, 30, 64.5; cv2.setNumThreads(1)
src = open(AQ + '/salva1.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
VOZ = json.load(open(AQ + '/../voces/salva1.json'))
# versión corta (CORTO=1): sin la votación A/B. Se quitan los fotogramas 1418-1755 y la silla vacía aparece medio segundo antes
CORTO = os.environ.get('CORTO'); F0, F1 = 1418, 1756; X0, X1 = F0 / FPS, F1 / FPS
if CORTO: TOMAS = [(n, X1 if n == 's29' else a, X1 if n == 's28' else b) for n, a, b in TOMAS]; VOZ = [p for p in VOZ if not 47.2 < p['t'] < 59]
ease = lambda u: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, u))); lerp = lambda a, b, u: a + (b - a) * u
sale = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
def bote(u): u = min(1, max(0, u)); return 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2   # entra pasándose un poco
def fte(n, t): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', t)

# cámara de cada toma: zoom inicial/final, desplazamiento (px a 1080) y golpe de entrada
CAM = dict(s01=(1.0, 1.13, 0, 0, 0, -18), s02=(1.02, 1.14, -14, 10, 14, 26), s03=(1.0, 1.15, 0, -24, 0, 22), s04=(1.12, 1.03, 16, 0, -14, 10), s05=(1.0, 1.1, 0, 0, 0, 0), s06=(1.0, 1.06, -20, 0, 20, 0), s07=(1.1, 1.02, 0, 0, 0, 0), s08=(1.1, 1.0, 0, 0, 0, 0), s09=(1.02, 1.1, 14, 0, -10, 0),
 s10=(1.03, 1.12, 0, 0, 0, 0), s11=(1.12, 1.04, -12, 0, 12, 0), s12=(1.03, 1.13, 0, 0, 0, 0), s13=(1.0, 1.06, 0, 0, 0, 0), s14=(1.02, 1.12, 0, 0, 0, -20), s15=(1.0, 1.06, -24, 0, 24, 0), s16=(1.02, 1.12, 0, 0, 0, 0), s17=(1.0, 1.08, 16, 0, -6, 20), s18=(1.0, 1.12, 30, 0, -12, 0), s19=(1.0, 1.1, 0, 0, 0, 6), s20=(1.08, 1.02, 0, 0, 0, 0), s21=(1.0, 1.1, 0, 0, 0, 0),
 s22=(1.0, 1.08, -20, 0, 14, 0), s24=(1.02, 1.1, 0, 20, 0, -6), s25=(1.0, 1.13, 0, 0, 0, 0), s26=(1.09, 1.0, 0, 0, 0, 0), s27=(1.02, 1.12, 0, 0, 0, 0), s28=(1.0, 1.08, 0, 0, 0, 0), s29=(1.0, 1.16, 0, 0, 0, 14), s30=(1.0, 1.1, 0, 0, 0, 0), s23=(1.04, 1.0, 0, 0, 0, 0))
FRIO = {'s01', 's02', 's03', 's04', 's05', 's15', 's16', 's17', 's29', 's23', 's25'}
SEMB = {'s10': .8, 's12': .5, 's13': .55, 's14': .35, 's08': .6, 's26': .3}
@lru_cache(2)
def info(n): return json.load(open(CAP + n + '/pos.json'))
def borde_limpio(b):   # pocas muestras dejan grano en el contorno: se alisa solo ahí
    al = b[..., 3]; e = cv2.GaussianBlur((((al > .02) & (al < .98)) * 1).astype(np.float32), (0, 0), 1.6); e = np.clip(e * 3, 0, 1)[..., None]; return b * (1 - e) + cv2.GaussianBlur(b, (0, 0), 1.5) * e
def lee(f):
    a = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    if a.shape[2] == 4: b = a.astype(np.float32) / 255; b[..., :3] *= b[..., 3:]; return borde_limpio(b)
    return a.astype(np.float32) / 255
@lru_cache(4)
def fija(n, c): f = CAP + f'{n}/{c}.png'; return lee(f) if os.path.exists(f) else None
@lru_cache(6)
def muneco(n, f): return lee(CAP + f'{n}/{f}')
def mover(img, x, y, esc, z, dx, dy, alfa, borde=cv2.BORDER_CONSTANT):
    """img colocada en (x,y) del lienzo con escala esc (px de salida por px suyo) y cámara z,dx,dy respecto al centro."""
    M = np.float32([[esc * z, 0, (x - W / 2) * z + W / 2 + dx], [0, esc * z, (y - H / 2) * z + H / 2 + dy]]); M[:, 2] += (M[0, 0] - 1) * .5
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC if esc * z > .9 else cv2.INTER_AREA, borderMode=borde)
def sobre(b, a): return b * (1 - a[..., 3:]) + a[..., :3]
def toma(t):
    for n, a, b in TOMAS:
        if a <= t < b: return n, a, b
    return TOMAS[-1]
def camara(n, a, b, t):
    z0, z1, x0, y0, x1, y1 = CAM[n]; u = (t - a) / (b - a); e = ease(u) * .55 + u * .45; z = lerp(z0, z1, e); v = t - a; z *= 1 + .07 * (1 - sale(v / .28)) if v < .28 and n not in ('s01', 's23') else 1
    k = SEMB.get(n, 0); dx = lerp(x0, x1, e) + 2.2 * math.sin(t * 1.3) + 7 * k * math.sin(t * 31); dy = lerp(y0, y1, e) + 1.8 * math.cos(t * 1.1) + 9 * k * math.sin(t * 37 + 1)
    return z, dx, dy
_yy, _xx = np.mgrid[:H, :W].astype(np.float32); VIN = 1 - .36 * np.clip(((_xx / W - .5) ** 2 * 1.5 + (_yy / H - .5) ** 2) * 2 - .12, 0, 1)[..., None]; RUIDO = np.random.default_rng(5).normal(0, .011, (H + 64, W + 64, 1)).astype(np.float32)
def color(im, n, t):
    f = n in FRIO; im = np.clip(im, 0, 1); br = cv2.GaussianBlur(cv2.resize(np.clip(im - .72, 0, 1), (W // 6, H // 6), interpolation=cv2.INTER_AREA), (0, 0), 9); im = im + cv2.resize(br, (W, H)) * (.75 if f else .4)
    g = im @ np.float32([.114, .587, .299]); sat = 1.02 if f else 1.04; im = g[..., None] + (im - g[..., None]) * sat; im = np.clip(im, 0, 1); im = im if f else im * .93; im = im + (im * im * (3 - 2 * im) - im) * (.5 if f else .38); im *= np.float32([1.06, 1.0, .95]) if f else np.float32([1.06, 1.01, .97])
    if n == 's03': im *= 1 - .22 * max(0, math.sin(t * 23) * math.sin(t * 7.3)) * (8.6 < t < 9.6)
    i, j = int(t * 997) % 64, int(t * 613) % 64; return np.clip(im * VIN + RUIDO[i:i + H, j:j + W], 0, 1)
def escena(t):
    n, a, b = toma(t); I = info(n); z, dx, dy = camara(n, a, b, t); v = t - a; l = fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; q = dict(q, f=None) if t < I['t0'] - 1e-6 else q; c = fija(n, 'cerca'); ez = W / 1242; lw = l.shape[1]; an = I['W'] / 1242; el = W * an / lw; zl = 1 + (z - 1) * .55 + .012; xl = -(an - 1) * W / 2
    if n == 's13': xl += (an - 1) * W / 2 * 1.0 * (1 - 2 * min(1, v / (b - a))) * .96
    im = mover(l, xl, 0, el, zl, dx * .45, dy * .45, 0, cv2.BORDER_REPLICATE); X = lambda p: ((p[0] / I['W'] * W * an - (an - 1) * W / 2 - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy)
    if n in VAPOR: im = vapor(im, n, t, z, dx, dy) if n != 's04' else im
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); a = (X((x2, 0))[0] - x) * 1.25
        if a > 5 and -a < x < W + a and 0 < y < H + a:
            o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x / 4), int(y / 4)), (int(a / 4), max(1, int(a / 11))), 0, 0, 360, 1, -1, cv2.LINE_AA); im = im * (1 - .55 * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, a / 26)), (W, H))[..., None])
    if c is not None: im = sobre(im, mover(c, -(an - 1) * W / 2, 0, W * an / c.shape[1], z, dx, dy, 1))
    if 'pantalla' in I: im = pantalla(im, [X(p) for p in I['pantalla']], v)
    if q['f']: m = muneco(n, q['f']); s_ = W * an / q['w']; im = sobre(im, mover(m, q['x'] * W * an - (an - 1) * W / 2, q['y'] * H, s_, z, dx, dy, 1))
    if n == 's04': im = vapor(im, n, t, z, dx, dy)
    im = color(polvo(im, t, n), n, t); return im, n, a, b, v, q, X
# vapor de las tazas y motas de polvo en la luz
VAPOR = {'s01': [(.37, .60, .8), (.665, .628, .8)], 's02': [(.29, .765, .7), (.76, .80, .7)], 's04': [(.28, .70, .8), (.54, .715, 1.0)]}
_r = np.random.default_rng(9); HUMO = [cv2.GaussianBlur(_r.normal(0, 1, (256, 128)).astype(np.float32), (0, 0), s) for s in (6, 14)]; HUMO = sum(h / h.std() for h in HUMO) / 2; MOTAS = _r.random((38, 5))
def vapor(im, n, t, z, dx, dy):
    for k, (fx, fy, e) in enumerate(VAPOR[n]):
        w_, h_ = int(120 * e), int(300 * e); yy, xx = np.mgrid[:h_, :w_].astype(np.float32); u = yy / h_; mx = xx / w_ * 128 + 10 * np.sin(u * 7 + t * 1.6 + k) ; my = (yy / h_ * 150 + t * 46 + 60 * k) % 255; hu = cv2.remap(HUMO, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        cx = .5 + .1 * np.sin(u * 5 - t * 1.4) * (1 - u); g = np.exp(-((xx / w_ - cx) / (.07 + .15 * (1 - u))) ** 2) * np.clip((1 - u) * 6, 0, 1) * np.clip(u * 1.7, 0, 1) ** 1.3; a = np.clip(.5 + .5 * hu, 0, 1) * g * .42
        x = int((fx * W - W / 2) * z + W / 2 + dx - w_ / 2); y = int((fy * H - H / 2) * z + H / 2 + dy - h_); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w_), min(H, y + h_)
        if x1 > x0 and y1 > y0: a = a[y0 - y:y1 - y, x0 - x:x1 - x, None]; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - a) + a * np.float32([.93, .95, .97])
    return im
def polvo(im, t, n):
    cap = np.zeros((H // 4, W // 4), np.float32)
    for x, y, r, s, f in MOTAS:
        px = (x + .02 * math.sin(t * s + f * 9)) % 1 * W / 4; py = (y - t * .012 * (1 + s)) % 1 * H / 4; cv2.circle(cap, (int(px * 8), int(py * 8)), int((1 + 2.6 * r) * 8), float(.35 + .65 * f) * (.6 + .4 * math.sin(t * 2 * s + f * 20)), -1, cv2.LINE_AA, 3)
    cap = cv2.GaussianBlur(cap, (0, 0), 1.4); return im + cv2.resize(cap, (W, H))[..., None] * np.float32([.55, .8, 1]) * (.13 if n in FRIO else .08)
@lru_cache(8)
def tex(n): return cv2.resize(cv2.imread(S + f'tex/{n}.png'), (620, 1314), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def pantalla(im, pts, v):
    """La carta en el móvil, dibujada nítida sobre la pantalla: se suman platos y se envía."""
    e = 'carta0' if v < .72 else 'carta1' if v < 1.25 else 'carta2' if v < 1.88 else 'carta4'; a = tex(e).copy()
    for t0, (x, y) in ((.72, (.855, .31)), (1.25, (.855, .44)), (1.88, (.5, .915))):
        u = (v - t0) / .45
        if 0 <= u < 1: o = a.copy(); cv2.circle(o, (int(x * 620), int(y * 1314)), int(20 + 150 * sale(u)), (1, 1, 1), -1, cv2.LINE_AA); a = a * (1 - .45 * (1 - u)) + o * .45 * (1 - u)
    if v < .3: a = a * ease(v / .3) + np.float32([.05, .03, .02]) * (1 - ease(v / .3))
    M = cv2.getPerspectiveTransform(np.float32([(0, 0), (620, 0), (620, 1314), (0, 1314)]), np.float32(pts)); w_ = cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_AREA); m = cv2.warpPerspective(np.ones((1314, 620, 1), np.float32), M, (W, H), flags=cv2.INTER_LINEAR)[..., None]; return im * (1 - m) + w_ * m * .97

# ------------------------------------------------------------------ rótulos
def a_np(i): a = np.asarray(i).astype(np.float32) / 255; a = a[..., [2, 1, 0, 3]].copy(); a[..., :3] *= a[..., 3:]; return a
@lru_cache(200)
def pildora(txt, tam, fondo, tinta, radio=22, px=34, py=16, sombra=1, borde=None, grad=None, giro=0):
    f = fte('Black', tam); w_ = int(f.getlength(txt)); h_ = int(tam * 1.0); m = 40; A, L = w_ + 2 * px + 2 * m, h_ + 2 * py + 2 * m; i = Image.new('RGBA', (A, L), (0, 0, 0, 0)); d = ImageDraw.Draw(i); caja = (m, m, A - m, L - m)
    if sombra: d.rounded_rectangle((m, m + 10, A - m, L - m + 10), radio, fill=(0, 0, 0, 150)); i = i.filter(ImageFilter.GaussianBlur(12)); d = ImageDraw.Draw(i)
    if grad:
        g = np.zeros((L, A, 4), np.uint8); u = np.linspace(0, 1, A)[None, :, None]; g[..., :3] = (np.array(grad[0]) * (1 - u) + np.array(grad[1]) * u); g[..., 3] = 255; mk = Image.new('L', (A, L), 0); ImageDraw.Draw(mk).rounded_rectangle(caja, radio, fill=255); i.paste(Image.fromarray(g), (0, 0), mk); d = ImageDraw.Draw(i)
    else: d.rounded_rectangle(caja, radio, fill=fondo)
    if borde: d.rounded_rectangle(caja, radio, outline=borde, width=6)
    d.text((A / 2, L / 2 + tam * .01), txt, font=f, fill=tinta, anchor='mm'); return a_np(i.rotate(giro, Image.BICUBIC, True) if giro else i)
def pega(im, a, cx, cy, esc=1, alfa=1, giro=0):
    if esc <= .02 or alfa <= 0: return im
    h_, w_ = a.shape[:2]; c, s = math.cos(giro) * esc, math.sin(giro) * esc; M = np.float32([[c, -s, cx - (c * w_ - s * h_) / 2], [s, c, cy - (s * w_ + c * h_) / 2]]); R = max(w_, h_) * esc; x0, x1, y0, y1 = int(max(0, cx - R)), int(min(W, cx + R)), int(max(0, cy - R)), int(min(H, cy + R))
    if x1 <= x0 or y1 <= y0: return im
    M[0, 2] -= x0; M[1, 2] -= y0; b = cv2.warpAffine(a, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR) * alfa; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - b[..., 3:]) + b[..., :3]; return im
COL = dict(a='#ffe14d', n='#c8ff7a', d='#ffb36b', g='#ff9ed2', k='#8fe3ff'); CLAVES = {'siete', 'noches', 'siempre', 'cuarenta', 'carmen', 'veinte', 'nadie', 'dos', 'costumbre', 'internet', 'pasa', 'llena', 'carta', 'joven', 'cuenta', 'piernas', 'caso', 'voy', 'vayan', 'abuelo', 'aquí', 'móvil', 'solos', 'pedido', 'levantado', 'llevas', 'pierna', 'una', 'catorce', 'nietos', 'diecinueve', 'vosotros', 'a', 'b', 'silla', 'ti', 'yo', 'sitio'}
limpia = lambda p: re.sub(r'[«»¡!¿?.,…]', '', p).lower()
def grupos():
    g = []; a = []
    for i, p in enumerate(VOZ):
        a.append(p); s = VOZ[i + 1] if i + 1 < len(VOZ) else None
        if re.search(r'[.,?!…:]$', p['p']) or len(a) >= 3 or s is None or s['q'] != p['q'] or s['t'] - p['fin'] > .35 or sum(len(x['p']) for x in a) + len(s['p']) > 17: g.append(a); a = []
    return g
GR = grupos()
@lru_cache(400)
def palabra(txt, est, q):
    """est: 0 aún no dicha, 1 dicha, 2 clave."""
    t = 84; f = fte('Black', t); w_ = int(f.getlength(txt)); m = 46; i = Image.new('RGBA', (w_ + 2 * m, 190), (0, 0, 0, 0)); d = ImageDraw.Draw(i); c = (i.width / 2, 95)
    if est == 2: d.rounded_rectangle((m - 22, 34, i.width - m + 22, 156), 22, fill=(0, 0, 0, 170)); i = i.filter(ImageFilter.GaussianBlur(9)); g = np.zeros((190, i.width, 4), np.uint8); u = np.linspace(0, 1, i.width)[None, :, None]; g[..., :3] = np.array([225, 29, 46]) * (1 - u) + np.array([255, 122, 26]) * u; g[..., 3] = 255; mk = Image.new('L', i.size, 0); ImageDraw.Draw(mk).rounded_rectangle((m - 22, 32, i.width - m + 22, 152), 22, fill=255); i.paste(Image.fromarray(g), (0, 0), mk); d = ImageDraw.Draw(i)
    else: d.text((c[0], c[1] + 6), txt, font=f, fill=(0, 0, 0, 190), anchor='mm', stroke_width=9, stroke_fill=(0, 0, 0, 190)); i = i.filter(ImageFilter.GaussianBlur(8)); d = ImageDraw.Draw(i)
    d.text(c, txt, font=f, fill='#ffffff' if est == 2 else COL[q] if est == 1 else '#b9b9b9', anchor='mm', stroke_width=7, stroke_fill='#111111'); return a_np(i), w_
SUB = {'s02': (W / 2, 1590, 900), 's04': (W / 2, 1600, 900), 's20': (680, 1440, 510), 's17': (W / 2, 1500, 900), 's25': (W / 2, 1510, 900), 's30': (W / 2, 1535, 900)}   # tomas donde taparían la tarjeta
def subtitulos(im, t):
    for k, g in enumerate(GR):
        fin = min(GR[k + 1][0]['t'] - .05 if k + 1 < len(GR) else 99, g[-1]['fin'] + .3)
        if g[0]['t'] - .05 <= t < fin:
            tx = [re.sub(r'[,.…:]$', '', p['p']) for p in g]; ws = [palabra(x, 1, p['q'])[1] for x, p in zip(tx, g)]; es = 24; kl = [limpia(x) in CLAVES and (len(limpia(x)) > 1 or p['t'] > 56.4) and (limpia(x) != 'yo' or p['t'] > 58) for x, p in zip(tx, g)]; ex = [18 if k_ else 0 for k_ in kl]; tot = sum(ws) + es * (len(g) - 1) + 2 * sum(ex); cx, cy, mx = SUB.get(toma(t)[0], (W / 2, 1440, 960)); s = min(1, mx / tot); x = cx - tot * s / 2
            for p, y, w_, e, k_ in zip(g, tx, ws, ex, kl):
                dic = t >= p['t'] - .03; a, _ = palabra(y, (2 if k_ else 1) if dic else 0, p['q']); u = (t - p['t'] + .03) / .16; im = pega(im, a, x + (w_ / 2 + e) * s, cy, s * ((.8 + .2 * bote(u)) if dic else .92)); x += (w_ + es + 2 * e) * s
            return im
    return im
# contador de sillas: (segundo, ocupadas)
SILLAS = [(7.55, 0), (16.98, 1), (19.2, 2), (19.38, 3), (19.55, 4), (19.7, 5), (19.84, 6), (19.97, 7), (20.1, 8), (29.72, 7), (31.12, 6), (31.3, 5), (31.48, 4), (41.0, 5), (44.7, 6)]
def contador(im, t):
    if t < 7.55 or t >= 58.95 or 36.45 <= t < 40.4 or 10.7 <= t < 14.4: return im
    j = max(i for i, (a, _) in enumerate(SILLAS) if a <= t); t0, k = SILLAS[j]; baja = j and k < SILLAS[j - 1][1]; u = (t - t0) / .3; e = 1 + (.28 * math.exp(-u * 2.2) * math.cos(u * 5) if t - t0 < 1 else 0); e *= bote((t - 7.55) / .3)
    c = (178, 22, 30, 245) if (baja and t - t0 < .5) or 31.1 < t < 33.4 else (20, 120, 58, 245) if j and not baja and t - t0 < .5 else (17, 20, 30, 240); sx = 7 * math.sin(t * 60) if baja and t - t0 < .35 else 0
    im = pega(im, pildora('SILLAS LLENAS', 30, (255, 255, 255, 240), (17, 20, 30, 255), 14, 20, 8), W / 2 + sx, 158, min(1, e)); return pega(im, pildora(f'{k} / 100', 88, c, (255, 255, 255, 255), 26, 40, 14), W / 2 + sx, 240, e)
AMIGOS = ['TÚ', 'TU AMIGA', 'TU ABUELA', 'TU PRIMO', 'TU CUÑADO', 'TU JEFE', 'TU EX']
def etiqueta(im, txt, x, y, u, gr=((225, 29, 46), (255, 122, 26)), tam=50): a = pildora(txt, tam, (255, 255, 255, 255), (255, 255, 255, 255), 24, 28, 14, 1, None, gr); m = a.shape[1] / 2 - 30; return pega(im, a, min(W - m, max(m, x)), max(365, y), bote(u), 1, .03 * math.sin(u * 3))
def titulo(im, t):
    v = t if t < 10 else None
    if t < 4.28: s = 1 if t < 4.05 else 1 - ease((t - 4.05) / .2); p = 1 + .035 * math.exp(-t * 3) * math.sin(t * 14); 
    elif t > 64.0: s = bote((t - 64.0) / .28); p = 1
    else: return im
    im = pega(im, pildora('7 NOCHES', 128, (225, 29, 46, 255), (255, 255, 255, 255), 30, 44, 20), W / 2, 215, s * p); return pega(im, pildora('PARA SALVAR ESTE BAR', 64, (255, 216, 50, 255), (17, 17, 17, 255), 22, 30, 18), W / 2, 345, s, 1, -.02)
def rotulos(im, n, a, b, v, q, X, t):
    if n == 's03':   # lo que antes decía la voz («veinte sillas») ahora se lee
        sal = 1 - ease((t - 8.62) / .16); im = pega(im, pildora('HOY HE PUESTO', 70, (255, 255, 255, 255), (17, 17, 17, 255), 22, 32, 16), W / 2, 1330, bote((t - 7.5) / .28) * sal, 1, -.02); im = pega(im, pildora('100 SILLAS', 150, (255, 216, 50, 255), (17, 17, 17, 255), 32, 46, 22), W / 2, 1475, bote((t - 7.95) / .24) * sal, 1, .015)
    if n == 's06' and v > .75: x, y = X(q['cab'][0]); im = etiqueta(im, '¿TU NOMBRE?', x, y - 62, (v - .75) / .28, tam=62)
    if n == 's08':
        cj = []   # del más cercano (cabeza más baja en pantalla = más lejos aquí) al más lejano, sin pisarse
        for i, (p, tx) in enumerate(zip(q['cab'], AMIGOS)):
            x, y = X(p); m = fte('Black', 46).getlength(tx) / 2 + 34; x = min(W - m - 14, max(m + 14, x)); y = max(345, y - 30)
            if not -120 < X(p)[0] < W + 120: continue
            while any(abs(x - a) < m + b and abs(y - c) < 84 for a, b, c in cj): y += 84
            if y < 760: cj.append((x, m, y)); im = etiqueta(im, tx, x, y, (v - .08 - .06 * i) / .2, tam=46)
    if n == 's18' and v > .72:
        x, y = X(q['pto']); o = im.copy()
        for k in range(3):
            u = (v - .72 - k * .16) / .7
            if 0 < u < 1: cv2.circle(o, (int(x), int(y)), int(40 + 420 * sale(u)), (1, .85, .35), max(3, int(24 * (1 - u))), cv2.LINE_AA)
        im = im * .35 + o * .65
    if n == 's26': im = pega(im, pildora('A', 170, (225, 29, 46, 255), (255, 255, 255, 255), 100, 58, 26), 165, 520, bote((v - .1) / .3)); im = pega(im, pildora('14 NIETOS CON HAMBRE', 58, (255, 255, 255, 250), (17, 17, 17, 255), 20, 28, 14), W / 2, 1610, bote((v - 1.25) / .3), 1, -.015)
    if n == 's27': im = pega(im, pildora('B', 170, (26, 98, 224, 255), (255, 255, 255, 255), 100, 58, 26), 165, 520, bote((v - .1) / .3)); im = pega(im, pildora('ESPERANDO DESDE 2019', 58, (255, 255, 255, 250), (17, 17, 17, 255), 20, 28, 14), W / 2, 1610, bote((v - 1.5) / .3), 1, .015)
    if n == 's28':
        A = 1 + .25 * max(0, 1 - abs(v - 1.45) / .3); B_ = 1 + .25 * max(0, 1 - abs(v - 2.0) / .3); im = pega(im, pildora('A', 170, (225, 29, 46, 255), (255, 255, 255, 255), 100, 58, 26), 190, 545, A * bote(v / .3)); im = pega(im, pildora('B', 170, (26, 98, 224, 255), (255, 255, 255, 255), 100, 58, 26), W - 190, 545, B_ * bote((v - .12) / .3)); im = pega(im, pildora('14 NIETOS', 44, (255, 255, 255, 250), (17, 17, 17, 255), 16, 22, 10), 190, 672, bote((v - .3) / .3)); im = pega(im, pildora('DESDE 2019', 44, (255, 255, 255, 250), (17, 17, 17, 255), 16, 22, 10), W - 190, 672, bote((v - .4) / .3)); im = pega(im, pildora('¿A QUIÉN SE LA PONEMOS?', 58, (255, 216, 50, 255), (17, 17, 17, 255), 20, 28, 14), W / 2, 1610, bote((v - .3) / .3))
    if n == 's29': im = pega(im, pildora('FALTAN 94 SILLAS', 70, (17, 20, 30, 240), (255, 255, 255, 255), 24, 34, 18), W / 2, 240, bote((v - .5) / .3))
    if n == 's30' and v < 3: im = pega(im, pildora('COMENTA «YO»', 96, (225, 29, 46, 255), (255, 255, 255, 255), 28, 42, 22, 1, None, ((225, 29, 46), (255, 122, 26))), W / 2, 240, bote((v - .05) / .3) * (1 + .03 * math.sin(v * 9)))
    return im
def cuadro(t):
    im, n, a, b, v, q, X = escena(t); im = rotulos(im, n, a, b, v, q, X, t); im = titulo(contador(im, t), t); im = subtitulos(im, t)
    if v < .07 and n in ('s07', 's13', 's20', 's21'): im = im + (1 - im) * .35 * (1 - v / .07)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)

EF = [('grillo', 8.2, .35), ('pop', 7.5, .45), ('sello', 7.98, .4), ('grillo', 9.8, .3), ('rueda', 11.0, .25), ('clink', 11.75, .25), ('latido', 12.9, .3), ('ding', 14.42, .6), ('ding', 14.62, .4), ('puerta', 14.4, .3), ('pop', 15.2, .45), ('moneda', 16.98, .3), ('boing', 17.05, .16), ('moneda', 19.2, .25), ('moneda', 19.38, .25), ('moneda', 19.55, .25), ('moneda', 19.7, .25), ('moneda', 19.84, .25), ('moneda', 19.97, .25), ('cofre', 20.1, .35), ('murmullo3', 19.0, .5), ('murmullo2', 21.8, .4),
 ('sello', 22.32, .35), ('sello', 22.75, .3), ('sello', 24.28, .35), ('zas', 22.18, .4), ('zas', 23.03, .4), ('zas', 24.18, .4), ('clink', 25.3, .14), ('copa1', 25.9, .22), ('clink', 26.4, .25), ('copa2', 26.9, .22), ('boing', 27.6, .28), ('boing', 28.3, .24), ('rayado', 28.88, .45), ('miss', 29.72, .16), ('miss', 31.12, .22), ('miss', 31.3, .22), ('miss', 31.48, .2), ('puerta', 31.1, .22), ('latido', 32.3, .4), ('pop', 33.55, .5), ('sello', 34.95, .12),
 ('zas', 36.5, .35), ('tap', 37.15, .8), ('ding', 37.2, .55), ('tap', 38.72, .7), ('tap', 39.25, .4), ('tap', 39.88, .8), ('caja', 39.95, .4), ('ding', 40.45, .5), ('xp', 41.0, .35), ('zas', 41.93, .35), ('boing', 42.02, .3), ('clink', 44.66, .14), ('moneda', 44.74, .12), ('sello', 45.75, .2), ('riser', 49.4, .3), ('sello', 50.42, .4), ('pop', 51.42, .4), ('pop', 51.64, .4), ('pop', 51.86, .4), ('pop', 52.08, .4), ('sello', 53.28, .2), ('grillo', 55.7, .3), ('zas', 56.45, .4), ('tick', 57.6, .7), ('tick', 58.2, .7), ('redoble', 58.1, .2), ('hit', 58.97, .35), ('sello', 59.36, .16), ('pop', 61.0, .5), ('latido', 63.6, .35)]
def sonido(ent, sal, fondo=False):   # fondo=True: solo música y efectos, para medir si tapan la voz
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; ins = ['-i', D + f'voces/salva1{"_corto" if CORTO else ""}.mp3', '-i', D + f'musica/salva1_{"corto" if CORTO else "bar"}.mp3']; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', f'[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.42,afade=t=in:d=0.3,afade=t=out:st={FIN-.35}:d=0.35[m0]', '[m0][sc]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=350[mus]']; et = '[voz][mus]'
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]volume={g},adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'{et}amix=inputs={len(ef)+2}:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
def corto(ent, sal, solo_audio=False):   # ent = vídeo mudo sin los fotogramas F0-F1 (lo hace el modo video)
    D = AQ + '/../';  fin = (1935 - (F1 - F0)) / FPS
    x = ['-map', '0:v', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-b:v', '5800k', '-maxrate', '9000k', '-bufsize', '14000k', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-passlogfile', S + 'corto']
    for n, o in () if solo_audio else (('1', ['-f', 'null', '-']), ('2', [S + 'corto_mudo.mp4'])): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *x, '-pass', n, *o], check=True)
    for e, o, c0, c1 in (('voces/salva1.mp3', 'voces/salva1_corto.mp3', 47.2, 59.04), ('musica/salva1_bar.mp3', 'musica/salva1_corto.mp3', X0, 58.94)):   # hueco de silencio con la silla sola
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', D + e, '-filter_complex', f'[0:a]aresample=44100,aformat=channel_layouts=stereo,asplit=2[p][q];[p]atrim=0:{c0},afade=t=out:st={c0-.12}:d=0.12,apad=whole_dur={X0+(c1-X1):.4f}[a];[q]atrim={c1},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,volume={.55 if "musica" in e else 1}[b];[a][b]concat=n=2:v=0:a=1[o]', '-map', '[o]', '-b:a', '192k', D + o], check=True)
    global FIN, EF; FIN = fin; EF = [(n, t if t < X0 else t - (X1 - X0), g) for n, t, g in [('hit', X1 + .02, .3) if e[0] == 'hit' and 58 < e[1] < 59.5 else e for e in EF] if t < X0 or t >= X1]; sonido(S + 'corto_mudo.mp4', sal)
def tramo(a, b, f):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-threads', '1', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', f], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(cuadro(i / FPS).tobytes())
    p.stdin.close(); p.wait()
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'corto': corto(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    elif m == 'tramo': tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(64.5 * FPS)); tr = [(0, F0), (F1, N)] if CORTO else [(0, N)]; c = [(x, min(x + 134, y)) for p, y in tr for x in range(p, y, 134)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]
        subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); (corto if CORTO else sonido)(S + 'mudo.mp4', sys.argv[2])
