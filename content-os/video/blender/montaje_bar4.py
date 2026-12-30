"""Montaje de «Si yo tuviera un bar…»: capas de Cycles + pantallas animadas (pantallas_bar4.py), comida que sale del móvil, pantalla partida, transiciones, subtítulos y sonido.
  python montaje_bar4.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['SALVA'] = os.environ['BAR4'] = S = os.environ.get('BAR4', '/tmp/claude-0/s/395794575478/scratchpad/bar4/')
sys.path.insert(0, AQ); import montaje as M; from montaje import *; import pantallas_bar4 as P; from pantallas_bar4 import comida_np, con_ojos
FIN = 46.6; src = open(AQ + '/bar4.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]; T0 = {n: a for n, a, _ in TOMAS}
TOMAS = [(n, a, T0['s09'] if n == 's08' else b) for n, a, b in TOMAS]; M.TOMAS = TOMAS; M.VOZ = VOZ = json.load(open(AQ + '/../voces/si_yo_tuviera_un_bar.json')); M.FRIO = set(); M.VAPOR = {}; M.SEMB = {}
cam = lambda z0, z1, x0=0, y0=0, x1=0, y1=0: (z0, z1, x0, y0, x1, y1)
M.CAM = dict(s01=cam(1.03, 1.12, 0, 0, 0, 10), s02=cam(1.02, 1.1), s03=cam(1.02, 1.1, 0, 0, 10, 0), s04=cam(1.0, 1.05), s05=cam(1.05, 1.0), s06=cam(1.02, 1.1), s07=cam(1.0, 1.08, 0, 0, 0, -30), s08=cam(1.02, 1.08), s09=cam(1.02, 1.08), s10=cam(1.02, 1.1), s11=cam(1.02, 1.1), s12=cam(1.02, 1.14), s13=cam(1.1, 1.0), s14=cam(1.03, 1.12, 0, 20, 0, 40), s15=cam(1.12, 1.2, 0, 100, 0, 135), s16=cam(1.05, 1.1, 0, 40, 0, 70), s17=cam(1.0, 1.14), s18=cam(1.04, 1.1), s19=cam(1.0, 1.07, 0, 30, 0, 50), s20=cam(1.02, 1.12, 0, 0, 0, 30), s21=cam(1.12, 1.03, 0, 0, 0, 0))
M.COL = dict(r='#ffe14d', y='#ff9ed2', k='#8fe3ff'); M.CLAVES = {'nadie', 'mesa', 'carta', 'nada', 'gluten', 'filtras', 'cebolla', 'pones', 'pides', 'cocina', 'barra', 'wifi', 'tienes', 'camarero', 'toque', 'trivial', 'uruguay', 'treinta', 'ranking', 'chupito', 'chupitos', 'casa', 'código', 'día', 'cuenta', 'suyo', 'caja', 'euro'}; M.GR = M.grupos()
SUBY = dict(s02=1640, s03=1665, s04=1600, s05=1600, s06=1610, s07=1600, s08=1610, s10=1660, s11=1650, s12=1610, s13=1500, s14=1560, s15=1500, s16=1560, s17=1650, s18=1640, s19=1650, s20=1560); M.SUB = {n: (W / 2, y, 940) for n, y in SUBY.items()}
RO, NE, BL, AM = (225, 29, 46, 255), (17, 17, 17, 255), (255, 255, 255, 255), (255, 216, 50, 255); VE = (24, 150, 82, 255); RG = ((225, 29, 46), (255, 122, 26))
osc = lambda v, a, f, d: a * math.exp(-v * d) * math.sin(v * f) if v > 0 else 0
def pal(tx, n=0): return [p for p in VOZ if M.limpia(p['p']) == tx][n]['t']   # en qué segundo se dice una palabra
# ---------------------------------------------------------------- escena con profundidad
def warp(im, a, pts, al=1.0):   # pega una pantalla dibujada en cuatro esquinas
    h, w = a.shape[:2]; pts = np.float32(pts); L = max(np.linalg.norm(pts[1] - pts[0]), 1); e = L / w
    if e < .6: a = cv2.resize(a, None, fx=max(e, .05), fy=max(e, .05), interpolation=cv2.INTER_AREA); h, w = a.shape[:2]
    x0, y0 = np.floor(pts.min(0) - 2).astype(int); x1, y1 = np.ceil(pts.max(0) + 2).astype(int); x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if x1 - x0 < 2 or y1 - y0 < 2: return im
    q = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), pts - np.float32([x0, y0])); m = np.ones((h, w), np.float32); b = cv2.warpPerspective(np.dstack([a[..., :3], m]), q, (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR); im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - b[..., 3:] * al) + b[..., :3] * al; return im
ZIN = {'s04': 1.6, 's06': 1.35, 's13': 1.7, 's16': 1.3, 's20': 1.25}   # entra desde más cerca
def base(n, t, medio=None, detras=None, z_extra=1, fuera=(0, 0)):
    """Una toma entera: fondo, (cosas detrás), primer término, (pantallas), muñecos."""
    a, b = next((a, b) for m, a, b in TOMAS if m == n); b = 15.55 if n == 's08' else b; I = M.info(n); z, dx, dy = M.camara(n, a, b, t); v = t - a; iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; k = 0; j = 0
    for i, d in enumerate(I.get('fondos', [0])): j = i if t >= d else j
    l = M.fija(n, f"lejos{j or ''}"); l = M.fija(n, 'lejos') if l is None else l; c = M.fija(n, 'cerca')
    g = dict(s01=(1.72, .5, 7), s06=(1.12, .9, 7), s11=(1.66, .9, 7), s14=(.78, 1.0, 5), s18=(0, 1.2, 5), s19=(2.42, .4, 7), s21=(1.12, .9, 6)).get(n)
    if g and v >= g[0]: k = g[1] * math.exp(-(v - g[0]) * g[2])
    if n == 's18' and v >= 1.02: k += .7 * math.exp(-(v - 1.02) * 7)
    if n == 's02': k = max([.55 * math.exp(-(v - u) * 9) for u in (.5, .97, 1.44) if v >= u] + [0])
    if k > .01: dx += 22 * k * math.sin(v * 60); dy += 28 * k * math.cos(v * 47); z *= 1 + .05 * k
    if n in ('s13', 's16'): z *= 1 + .014 * abs(math.sin((t - 20) * 112 / 60 * math.pi))   # la cámara bota con la música
    z *= z_extra; z = max(z, 1 + 2 * abs(dx) / W, 1 + 2 * abs(dy) / H); dx += fuera[0]; dy += fuera[1]; X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); im = mover(l, 0, 0, W / l.shape[1], z, dx, dy, 0, cv2.BORDER_REPLICATE)[..., :3]
    if detras: im = detras(im, v, q, X)
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    if medio: im = medio(im, v, q, X, I)
    ff = q['f']
    while ff and not os.path.exists(M.CAP + n + '/' + ff): i_ = int(ff[1:4]) - 1; q = I['cuadros'][max(0, i_)]; ff = q['f'] if i_ >= 0 else None   # borrador: usa el último cuadro hecho
    if ff:
        A = M.muneco(n, ff)
        if n == 's16' and t < 27.24: A = A.copy(); A[:max(0, int((.1 - q['y']) * q['h']))] = 0   # el chupito aún no debe asomar por arriba
        im = sobre(im, mover(A, q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    return im, v, q, X, I
def zoomblur(im, f, cx=W / 2, cy=H / 2):   # desenfoque de zoom para las transiciones
    if f < .004: return im
    s_ = cv2.resize(im, (W // 2, H // 2), interpolation=cv2.INTER_AREA); o = np.zeros_like(s_); N = 7
    for i in range(N): e = 1 + f * i / (N - 1); o += cv2.warpAffine(s_, np.float32([[e, 0, cx / 2 * (1 - e)], [0, e, cy / 2 * (1 - e)]]), (W // 2, H // 2), borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(o / N, (W, H), interpolation=cv2.INTER_LINEAR)
def barrido(im, d, ver=0): k = int(abs(d) * 260); return im if k < 5 else cv2.blur(im, (1, k) if ver else (k, 1), borderType=cv2.BORDER_REPLICATE)
def destello(im, x, y, r, c, al):
    if al <= 0 or r < 2: return im
    x0, x1, y0, y1 = int(max(0, x - r)), int(min(W, x + r)), int(max(0, y - r)), int(min(H, y + r))
    if x1 <= x0 or y1 <= y0: return im
    d = np.hypot(M._xx[y0:y1, x0:x1] - x, M._yy[y0:y1, x0:x1] - y) / r; im[y0:y1, x0:x1] += (np.clip(1 - d, 0, 1) ** 2)[..., None] * np.float32(c[::-1]) * al; return im
def onda(im, x, y, u, c=(255, 226, 90), r=420, g=22):
    if 0 < u < 1: o = im.copy(); cv2.circle(o, (int(x), int(y)), int(30 + r * sale(u)), [k / 255 for k in c[::-1]], max(2, int(g * (1 - u))), cv2.LINE_AA); return im * (1 - .8 * (1 - u)) + o * .8 * (1 - u)
    return im
_g = np.random.default_rng(11); CF = _g.random((150, 8)); CC = np.float32([(46, 29, 225), (50, 216, 255), (232, 104, 34), (82, 190, 40), (200, 80, 255), (255, 255, 255)]) / 255
def confeti(im, t, t0, n=120):
    v = t - t0
    if v < 0: return im
    for i in range(n):
        a = CF[i]; lado = 1 if i % 2 else -1; x = W / 2 + lado * (W / 2 + 20) - lado * (380 + 760 * a[0]) * (1 - math.exp(-v * 2.4)); y = 1250 - (900 + 900 * a[1]) * (1 - math.exp(-v * 2.6)) + 560 * v * v * (.55 + .5 * a[2]); x += 26 * math.sin(v * 6 + a[3] * 9); w_ = 9 + 12 * a[4]; h_ = w_ * 1.7 * abs(math.cos(v * (5 + 7 * a[5]) + a[6] * 6)) + 2; r = v * 5 * (a[7] - .5) + a[3] * 6
        if -30 < x < W + 30 and -30 < y < H + 30: cv2.fillConvexPoly(im, cv2.boxPoints(((x, y), (w_, h_), math.degrees(r))).astype(np.int32), [float(c) for c in CC[i % 6]], cv2.LINE_AA)
    return im
def negro(im, a): return im * (1 - a)
# ---------------------------------------------------------------- las pantallas dentro de las tomas
def ui_carta(im, v, q, X, I, tg=None, d=0): return warp(im, P.carta(v + d, tg), [X(p) for p in I['pantallas']['m']])
VOL = [('hamburguesa', .135, .27, 310, -.06, 1), ('ensalada', .885, .33, 290, .07, 0), ('pizza', .125, .51, 320, .05, 1), ('bravas', .89, .56, 280, -.06, 0), ('flan', .13, .735, 270, .05, 0), ('tortilla', .885, .765, 290, -.05, 0)]
SEG = 6.39
def vuela(im, t, delante):
    """La comida sale de la pantalla y flota alrededor del móvil; al filtrar, lo que lleva gluten corre a esconderse detrás."""
    v = t - SEG; tg = t - 9.25
    for i, (n, fx, fy, w, g, glu) in enumerate(VOL):
        a = v - .045 * i
        if a <= 0: continue
        esc = glu and tg > .06
        if esc == delante: continue
        cara = glu and t > 8.3; u = sale(a / .34); sx, sy = P.SIT[[0, 4, 2, 3, 5, 1][i]]; x0, y0 = W / 2 + (sx - 310) * .95, 210 + sy * .95; x, y = fx * W, fy * H; x += 13 * math.sin(t * 1.9 + i * 1.7); y += 17 * math.sin(t * 2.5 + i * 2.1); e = .3 + .7 * bote(a / .4); gi = g + .05 * math.sin(t * 2.1 + i)
        if cara and not esc: x += 5 * math.sin(t * 34 + i) * (tg > -.35)   # tiemblan al ver venir el dedo
        if esc: k = ease((tg - .06) / .2); x = x + (W / 2 + (90 if fx > .5 else -90) - x) * k; e *= 1 - .22 * k; aso = ease((tg - .3) / .16) * (1 if n == 'hamburguesa' else .9); x += (-1 if fx < .5 else 1) * (0 if tg < .3 else 270 * aso); gi += (-.35 if fx < .5 else .35) * aso
        elif t > 9.6 and not glu: e *= 1 + .06 * math.sin((t - 9.6) * 14) * math.exp(-(t - 9.6) * 5)
        x, y = x0 + (x - x0) * u, y0 + (y - y0) * u - 190 * math.sin(math.pi * min(1, u)) * (1 - u); mi = (0 if abs(fx - .5) < .1 else (1 if fx < .5 else -1) * (.9 if tg < .1 else -.7), .15) if cara else None; s_ = con_ojos(n, 460, mi, .3 if n == 'hamburguesa' else .34, .17 if n == 'hamburguesa' else .16, .105 if n == 'hamburguesa' else .085) if cara else comida_np(n, 460)
        if not esc: som = np.zeros(s_.shape, np.float32); som[..., 3] = s_[..., 3] * .0
        im = pega(im, s_, x, y, w / 460 * e, 1, gi)
    return im
def t_carta(n, t):
    f = lambda im, v, q, X, I: ui_carta(im, t - 5.9, q, X, I, t - 9.25 if t >= 9.25 else None)
    im, v, q, X, I = base(n, t, medio=f, detras=lambda im, v, q, X: vuela(im, t, False))
    if n == 's04': im = destello(im, W / 2, 860, 900, (1, .86, .6), .7 * max(0, 1 - abs(t - SEG - .05) / .22))
    if n == 's05' and t > 9.25: x, y = X(tuple(np.mean(np.float32(I['pantallas']['m']), 0) + np.float32([-.5, -.69]) * np.abs(np.float32(I['pantallas']['m'][2]) - np.float32(I['pantallas']['m'][0])) / 2)); im = onda(im, x, y, (t - 9.25) / .4, (24, 220, 110), 230)
    return im, v, q, X
def t_pedir(t):
    ok = t >= 12.03; f = lambda im, v, q, X, I: warp(im, P.toque(P.pedido(int(ok)), 310, 1166, (t - 12.03) / .4), [X(p) for p in I['pantallas']['m']]); im, v, q, X, I = base('s07', t, medio=f); return im, v, q, X
def t_cocina(t, **k):
    k_ = 'cocina_' + str(int(t >= 12.9)); return base('s08', t, medio=lambda im, v, q, X, I: warp(im, P.tablet(k_), [X(p) for p in I['pantallas']['m']]), **k)
def t_barra(t, **k):
    k_ = 'barra_' + str(int(t >= 14.17)); return base('s09', t, medio=lambda im, v, q, X, I: warp(im, P.tablet(k_), [X(p) for p in I['pantallas']['m']]), **k)
def papel(im, t, t0, t1, p0, p1, alto):   # la comanda vuela de un sitio a otro
    u = (t - t0) / (t1 - t0)
    if not 0 <= u < 1: return im
    a = P.trozo(3) * 1; e = ease(u); x = p0[0] + (p1[0] - p0[0]) * e; y = p0[1] + (p1[1] - p0[1]) * e - alto * math.sin(math.pi * u); return pega(im, comanda(), x, y, .95 - .45 * u, 1, -.5 + 1.1 * u)
@lru_cache(2)
def comanda(): l = P.L(230, 300); l.caja(0, 0, 230, 300, (255, 254, 250), 14); l.txt(115, 54, 'MESA 4', 44, P.NEG, 'Black', 'mm'); [l.caja(28, 98 + 46 * i, (174, 130, 156, 100)[i], 22, (206, 202, 196) if i != 1 else P.ROJ, 8) for i in range(4)]; return P.sombra(l)
CORTE = 945
def partida(t):
    """Pantalla partida: cocina arriba, barra abajo, con el corte en diagonal."""
    v = t - 13.95; u = sale(v / .3); A, va, qa, Xa, Ia = t_cocina(t, fuera=(0, -330 * u), z_extra=1 - 0 * u); B, vb, qb, Xb, Ib = t_barra(t, fuera=(0, 1080 - 775 * u), z_extra=1.0); y = H + 80 - (H + 80 - CORTE) * u; m = np.clip((M._yy - (y + (M._xx - W / 2) * .1)) / 2 + .5, 0, 1)[..., None]; im = A * (1 - m) + B * m; g = np.clip(9.5 - np.abs(M._yy - (y + (M._xx - W / 2) * .1)), 0, 1)[..., None]; im = im * (1 - g) + g; return im, v, (qa, qb), (Xa, Xb), (Ia, Ib)
def t_wifi(t):
    k = int(t >= 16.85); f = lambda im, v, q, X, I: im; im, v, q, X, I = base('s10', t)
    if q.get('pan') and q['f']: im = warp(im, P.movil_wifi(k), [X(p) for p in q['pan']])
    return im, v, q, X
CHU = [(_g.uniform(-60, W + 60), _g.uniform(0, 1), _g.uniform(.5, 1.0), _g.uniform(-1, 1)) for _ in range(34)]
def lluvia(im, t, t0, t1):   # los ochenta chupitos con los que sueña el gracioso
    v = t - t0
    if v < 0: return im
    for i, (x, f, e, g) in enumerate(CHU):
        y = -160 + (v - .5 * f) * (1500 + 500 * e)
        if y > -150 and y < H + 200: im = pega(im, comida_np('chupito', 210), x, y, e, min(1, max(0, (t1 - t) / .12)), g * v * 3)
    return im
# ---------------------------------------------------------------- rótulos de cada toma
def rotulo(im, tx, tam, y, u, f=BL, c=NE, gr=None, giro=0, x=W / 2, esc=1): return pega(im, pildora(tx, tam, f, c, 26, 38, 20, 1, None, gr), x, y, bote(u) * esc, 1, giro)
def rotulos(im, n, v, q, X, t):
    if n == 's01':
        s1 = 1 if t < 1.5 else 1 - ease((t - 1.5) / .1); p = 1 + osc(t, .05, 22, 5)
        if s1 > 0: im = pega(im, pildora('SI YO TUVIERA', 104, NE, BL, 28, 40, 20), W / 2, 176, s1 * p); im = pega(im, pildora('UN BAR…', 172, RO, BL, 34, 56, 20, 1, None, RG), W / 2, 344, s1 * p, 1, -.02)
        if t > 1.55: im = rotulo(im, 'NADIE', 172, 180, (t - 1.55) / .2, RO, BL, RG, -.02, esc=1 + osc(t - 1.72, .1, 24, 7)); im = rotulo(im, 'LEVANTARÍA LA MANO', 78, 352, (t - 1.85) / .2, NE, BL)
        for k in range(2): im = onda(im, *X((.5 * 1242, .485 * 2208)), (t - 1.72 - .07 * k) / .5, (255, 240, 200), 620, 26)
    if n == 's02':
        for i, a in enumerate((.5, .97, 1.44)):
            if v >= a: x, y = X(q['ptos'][i]); im = onda(im, x, y, (v - a) / .42, (255, 226, 90), 260, 20)
        k = sum(v >= a for a in (.5, .97, 1.44)); d = v - (.5, .97, 1.44)[k - 1] if k else 0
        if k: im = pega(im, pildora(f'MESA {k}', 88, AM, NE, 28, 40, 18), W / 2 - 60, 606, 1 + osc(d, .16, 24, 8) if k > 1 else bote(d / .2), 1, (-.03, .03, -.02)[k - 1])
    if n == 's03' and v > .6:
        x, y = X(q['pto'])
        for k in range(3): im = onda(im, x, y, (v - .64 - k * .13) / .5, (110, 220, 255), 360, 20)
    if n == 's04':
        if t > 7.05: im = pega(im, P.noapp(), W / 2, 178, .82 * bote((t - 7.05) / .24) * (1 - .0)); 
        if t > pal('nada'): u = (t - pal('nada')) / .16; im = pega(im, P.cruz(), W / 2, 178, (2.2 - 1.2 * min(1, u)) * .8, min(1, u * 1.4))
    if n == 's05':
        if t > 9.3: im = rotulo(im, 'SIN GLUTEN', 104, 176, (t - 9.3) / .22, VE, BL)
        elif t < 9.2: im = rotulo(im, '¿SIN GLUTEN?', 96, 176, (t - 8.4) / .22, BL, NE)
    if n == 's06':
        im = rotulo(im, '¿SIN CEBOLLA?', 100, 190, (v - .12) / .22, BL, NE) if v < 1.12 else rotulo(im, 'SIN CEBOLLA', 120, 190, (v - 1.12) / .18, RO, BL, RG, -.02)
        if v > 1.12: x, y = X(q['pto']); im = onda(im, x + 40, y - 40, (v - 1.12) / .35, (255, 255, 255), 460, 34)
    if n == 's07': u = (t - 12.08) / .34; im = pega(im, comanda(), W / 2 + 60 * ease(u), 1420 - 1750 * ease(u) ** 1.6, .5 + .6 * min(1, u * 2), 1, .5 * u) if u > 0 else im
    if n == 's08': p = X(tuple(np.mean(np.float32(M.info('s08')['pantallas']['m']), 0))); im = papel(im, t, 12.42, 12.9, (600, 2100), p, 60); im = onda(im, *p, (t - 12.9) / .45, (255, 226, 90), 380, 24); im = rotulo(im, 'COMIDA A COCINA', 86, 180, (t - 12.95) / .22, (196, 74, 14, 255), BL)
    if n == 's09':
        (qa, qb), (Xa, Xb) = q, X; p = Xb(tuple(np.mean(np.float32(M.info('s09')['pantallas']['m']), 0))); im = papel(im, t, 13.97, 14.17, (560, 700), p, 30); im = onda(im, *p, (t - 14.17) / .45, (110, 200, 255), 320, 22); im = pega(im, pildora('COMIDA A COCINA', 86, (196, 74, 14, 255), BL, 26, 38, 20), W / 2, 180, 1); im = rotulo(im, 'BEBIDA A LA BARRA', 80, 1700, (t - 14.2) / .22, (18, 92, 138, 255), BL)
    if n == 's10':
        if t < 16.8: im = rotulo(im, '¿LA CLAVE', 88, 150, (v - .1) / .22, BL, NE, x=334); im = rotulo(im, 'DEL WIFI?', 88, 268, (v - .16) / .22, BL, NE, x=334)
        else: im = pega(im, P.clave(), W / 2, 268, .72 * bote((t - 16.85) / .28) * (1 + osc(t - 16.95, .05, 20, 6)))
    if n == 's11':
        a, b_, c = 17.95, 19.27, 19.5; s_ = bote((t - a) / .26) if t < c else 1 - ease((t - c) / .14); pul = t >= b_; y = 260; im = pega(im, P.boton(int(pul)), W / 2, y, .74 * s_ * (1 + .025 * math.sin(t * 11) * (not pul)) * (.95 if b_ <= t < b_ + .07 else 1)); im = onda(im, W / 2, y, (t - b_) / .45, (120, 255, 170), 560, 26)
        if v > 1.66: x, y = X(q['ptos'][0]); im = onda(im, x, y, (v - 1.66) / .4, (255, 255, 255), 330, 22)
    if n == 's12': h = v * 9; im = pega(im, P.reloj(int(h * 2) % 288), W / 2, 230, .85 * bote(v / .22))
    if n == 's13':
        im = onda(im, W / 2, 700, v / .5, (255, 80, 200), 900, 40)
        if t > 21.95: k = min(10, 1 + int((t - 21.95) / .062)); im = rotulo(im, f'{k} PREGUNTA{"S" if k > 1 else ""}', 112, 210, (t - 21.95) / .2, AM, NE, esc=1 + (osc(t - 22.55, .12, 22, 7) if k == 10 else 0))
    if n in ('s14', 's15'):
        if n == 's14': m_, e_ = (0, 1 if t < 23.73 else 2) if t > 23.11 else (-1, 0); u = v / .22
        else: m_, e_ = (2, 1 if t < 25.2 else 3) if t > 24.3 else (-1, 0); u = 1
        x = 11 * math.sin(t * 70) * math.exp(-(t - 23.73) * 6) if e_ == 2 else 0; im = pega(im, P.pregunta(m_, e_), W / 2 + x, 318, .66 * bote(u) * (1 + (osc(t - 25.2, .07, 22, 6) if e_ == 3 else 0)))
        if t > 26.05: im = rotulo(im, '¡Y EN 1930!', 80, 640, (t - 26.05) / .2, VE, BL, giro=.02, x=W / 2 + 225)
    if n == 's16':
        s_ = bote((t - 26.75) / .26) if t < 27.9 else 1 - .18 * ease((t - 27.9) / .2); im = pega(im, P.tablero(), W / 2, 336, .66 * s_); F = [('Abuela', 10), ('Nico', 7), ('Vega', 6)]; sw = ease((t - 27.22) / .28)
        for i, (nm, pt) in enumerate(F): pos = [2 - 2 * sw, sw, 1 + sw][i]; y = 336 + (-74 + 116 * pos) * s_; x = W / 2 + (-46 * math.sin(math.pi * sw) if i == 0 else 0) * s_; im = pega(im, P.fila(int(round(pos)) + 1, nm, pt if i or sw > .02 else 5, i == 0 and sw > .5), x, y, .66 * s_ * (1.06 if i == 0 and 0 < sw < 1 else 1)) if i else im
        pos = 2 - 2 * sw; im = pega(im, P.fila(int(round(pos)) + 1, 'Abuela', int(5 + 5 * sw), sw > .5), W / 2 - 40 * math.sin(math.pi * sw), 336 + (-74 + 116 * pos) * s_, .66 * s_ * (1 + .07 * math.sin(math.pi * sw)))
    if n == 's17':
        if t < 31.2: im = rotulo(im, 'EL QUE PIDE DESDE CASA', 70, 170, (v - .15) / .22, NE, BL)
        if t > 31.95: k = min(80, int(80 * ease((t - 31.95) / .62)) + 1); im = rotulo(im, f'{k} CHUPITO{"S" if k > 1 else ""}', 128, 1440, (t - 31.95) / .18, RO, BL, RG, -.02, esc=1 + (osc(t - 32.6, .1, 22, 6)))
    if n == 's18':
        e = 1 + osc(v, .16, 30, 7); im = pega(im, pildora('CÓDIGO', 132, RO, BL, 30, 46, 18), W / 2, 178, e * min(1, .4 + v / .08), 1, -.02) if v < .95 else im; im = pega(im, pildora('INCORRECTO', 132, RO, BL, 30, 46, 18), W / 2, 344, e * min(1, .4 + v / .08), 1, .015) if v < .95 else im
        if t > 34.3:
            fi = 35.42; hoy, man = '4827', '1936'; im = rotulo(im, 'CÓDIGO DE HOY' if t < 35.0 else 'MAÑANA, OTRO', 92, 470, (t - 34.3) / .2 if t < 35 else (t - 35.0) / .18, AM, NE)
            for i in range(4):
                para = fi - .12 + .09 * i; gir = 34.95 < t < para; c = hoy[i] if t <= 34.95 else str((int(t * 34) + i * 3) % 10) if gir else man[i]; y = 730 + (18 * math.sin(t * 50 + i) if gir else 0); im = pega(im, P.cifra(c, (225, 38, 46) if t <= 34.95 else (34, 104, 232) if gir else (24, 150, 82)), W / 2 + 234 * (i - 1.5), y, .79 * bote((t - 34.36 - .05 * i) / .22) * (1 + (osc(t - para, .1, 22, 8) if t > para else 0)))
    if n == 's19':
        T, Z_ = 37.86, 38.27; s_ = bote((t - 36.02) / .3)
        if t < T: y = 330 - 520 * (1 - sale((t - 36.0) / .3)); im = pega(im, P.tique(), W / 2, y, .74, 1, .012 * math.sin(t * 5) + (.02 * math.sin(t * 60) if t > T - .18 else 0))
        else:
            for i in range(4):
                u = ease((t - T) / (Z_ - T - .02)) if t < Z_ else 1; ox, oy = W / 2 + (-196 if i % 2 == 0 else 196), 225 + 215 * (i // 2); cx, cy = X(q['cab'][i]); fx, fy = min(W - 140, max(140, cx)), cy - 90 + (0, -34, 0, 118)[i]
                if i == 3: fx, fy = min(W - 140, cx - 10), cy + 110
                x, y = ox + (fx - ox) * u, oy + (fy - oy) * u - 150 * math.sin(math.pi * u); im = pega(im, P.trozo(i), x, y, (.9 - .26 * u) * (1 + (osc(t - Z_, .14, 24, 8) if t > Z_ else 0)), 1, (.3 * math.sin(i * 2 + u * 9)) * (1 - u) + (.0, -.03, .03, -.09)[i] * u)
    if n == 's20':
        if t < 40.3: im = rotulo(im, 'Y AL CERRAR…', 100, 190, (v - .05) / .22, BL, NE)
        elif t < 42.1: im = rotulo(im, 'FALTA 1 EURO', 124, 200, (t - 40.36) / .18, RO, BL, RG, esc=1 + osc(t - 40.4, .08, 26, 6))
        else: im = rotulo(im, 'CUADRA', 132, 200, (t - 42.1) / .18, VE, BL)
    if n == 's21':
        if t < 43.62: im = rotulo(im, '¿TIENES UN BAR?', 100, 196, (v - .03) / .2, NE, BL)
        else: p = 1 + .035 * max(0, math.sin((t - 43.7) * 112 / 60 * math.tau)); im = rotulo(im, 'COMENTA', 100, 158, (t - 43.62) / .18, NE, BL); im = rotulo(im, '«MESA»', 200, 336, (t - 44.25) / .2, RO, BL, RG, -.02, esc=p)
        if v > 1.12: x, y = X(q['pto']); im = onda(im, x, y, (v - 1.12) / .45, (255, 226, 90), 420, 28)
    return im
def corona(im, x, y, e):   # la corona de la campeona
    @lru_cache(1)
    def f(): l = P.L(260, 170); l.d.polygon([(a * P.K, b * P.K) for a, b in ((10, 160), (0, 40), (70, 95), (130, 0), (190, 95), (260, 40), (250, 160))], fill=(255, 200, 40)); [l.circ(a, b, 15, (225, 38, 46)) for a, b in ((60, 132), (130, 126), (200, 132))]; return P.sombra(l, 10, 6, 30)
    return pega(im, f(), x, y, e)
def cuadro(t):
    n, a, b = M.toma(t); v = t - a; quinto = None
    if n in ('s04', 's05'): im, v, q, X = t_carta(n, t)
    elif n == 's07': im, v, q, X = t_pedir(t)
    elif n == 's08': im, v, q, X, I = t_cocina(t)
    elif n == 's09': im, v, q, X, I = partida(t)
    elif n == 's10': im, v, q, X = t_wifi(t)
    elif n == 's03': im, v, q, X, I = base(n, t); im = warp(im, P.carta(t - 5.28) if v > .7 else np.full((60, 28, 3), .05, np.float32) + np.float32([.09, .05, .03]), [X(p) for p in q['pan']]) if q.get('pan') else im
    elif n == 's17': im, v, q, X, I = base(n, t, detras=lambda im, v, q, X: lluvia(im, t, 32.1, 33.3))
    elif n == 's20': k = 0 if v < .95 else 1 if t < 42.05 else 2; cu = int(1283 * min(1, v / .9)) if k == 0 else 1283 if k == 1 else 1284; im, v, q, X, I = base(n, t, medio=lambda im, v, q, X, I: warp(im, P.caja_(k, cu), [X(p) for p in I['pantallas']['m']]))
    else: im, v, q, X, I = base(n, t)
    if n in ('s04', 's05'): im = vuela(im, t, True)
    im = M.color(M.polvo(im, t, n), n, t)
    if n == 's15' and t > 25.2: im = confeti(im, t, 25.2, 70)
    if n == 's16': im = confeti(im, t, 28.8, 150); (t > 28.14) and (im := corona(im, *(lambda p: (p[0], p[1] - 96))(X(q['cab'][1])), .62 * bote((t - 28.14) / .25)))
    # transiciones: entra desde un zoom o un barrido, sale hacia el siguiente plano
    w = b - t
    if n == 's03' and w < .16: im = zoomblur(im, .5 * (1 - w / .16), *X(q['pto']))
    if v < .16 and n in ('s04', 's13', 's20'): im = zoomblur(im, .4 * (1 - v / .16))
    if n in ('s06', 's10', 's17', 's19') and v < .13: d = 1 - v / .13; im = barrido(np.roll(im, int(260 * d * d * (1 if n != 's17' else -1)), 1), d)
    if n in ('s08', 's11') and v < .13: d = 1 - v / .13; im = barrido(np.roll(im, int(300 * d * d), 0), d, 1)
    if n in ('s12', 's16') and w < .12: im = zoomblur(im, .35 * (1 - w / .12))
    if n == 's13' and v < .3: im = im + (np.float32([1, .75, .95]) - im) * (1 - v / .3) ** 2
    if n in ('s14', 's21') and v < .1: im = im + (1 - im) * .5 * (1 - v / .1)
    if n == 's18' and v < .5: r = .5 * (1 - v / .5) * (.6 + .4 * math.sin(v * 60)); im = im * (1 - r) + r * np.float32([.05, .02, .85]); d = int(16 * (1 - v / .5)); im = np.dstack([np.roll(im[..., 0], d, 1), im[..., 1], np.roll(im[..., 2], -d, 1)]) if d else im
    im = np.ascontiguousarray(im).astype(np.float32); im = rotulos(im, n, v, q, X, t); im = im if n in ('s01', 's09', 's21') else M.subtitulos(im, t); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': from sonido_bar4 import sonido; sonido(sys.argv[2], sys.argv[3], FIN, len(sys.argv) > 4)
    else:
        from sonido_bar4 import sonido; N = int(round(FIN * FPS)); c = [(x, min(x + 60, N)) for x in range(0, N, 60)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2], FIN)
