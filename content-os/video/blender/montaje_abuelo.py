"""Montaje de «Nos hemos dejado al abuelo» (usa las piezas de montaje.py).
  python montaje_abuelo.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['SALVA'] = S = os.environ.get('ABUELO', '/tmp/claude-0/s/395794575478/scratchpad/abu/')
sys.path.insert(0, AQ); import montaje as M; from montaje import *
FIN = 42.4; src = open(AQ + '/abuelo.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
VOZ = json.load(open(AQ + '/../voces/abuelo.json')); M.TOMAS, M.VOZ, M.VAPOR = TOMAS, VOZ, {}; M.FRIO = {'s07', 's08'}
COCHE = {'s01', 's02', 's03', 's04', 's06', 's25', 's26'}; FIESTA = {'s09', 's10', 's11', 's12', 's13', 's14', 's15', 's17', 's24'}
#            zoom0 zoom1  x0  y0  x1  y1
CAM = dict(s01=(1.13, 1.0, 0, 0, 0, 14), s02=(1.02, 1.12, 10, 0, -10, 0), s03=(1.02, 1.12, -10, 0, 10, 0), s04=(1.0, 1.12, 14, 0, -16, 0), s05=(1.03, 1.1, 20, 0, -20, 0), s06=(1.0, 1.12, 0, 0, 0, 10), s07=(1.0, 1.14, 0, 0, 0, 20), s08=(1.12, 1.0, 0, 0, 0, 0), s09=(1.16, 1.0, 0, 0, 0, 0), s10=(1.0, 1.1, -20, 0, 20, 0), s11=(1.02, 1.1, 16, 0, -10, 0), s12=(1.0, 1.1, 0, 0, 0, 10), s13=(1.0, 1.13, 30, 0, -10, 0),
 s14=(1.0, 1.1, 0, 0, 0, 6), s15=(1.1, 1.0, 14, 0, 0, 0), s16=(1.0, 1.08, 0, 0, 0, 0), s17=(1.08, 1.0, -20, 0, 20, 0), s18=(1.0, 1.12, 0, 0, 0, 10), s19=(1.0, 1.14, 0, 0, 0, 16), s20=(1.02, 1.12, 0, 0, 0, 0), s21=(1.05, 1.14, 0, 0, 0, 10), s22=(1.0, 1.08, 0, 0, 0, 0), s23=(1.1, 1.0, 0, 60, 0, 0), s24=(1.1, 1.0, 0, 0, 0, 0), s25=(1.0, 1.08, 0, 0, 0, 8), s26=(1.0, 1.14, 0, 0, 0, 0)); M.CAM = CAM
M.SEMB = SEMB = {'s05': .7, 's16': .9, 's10': .25, 's17': .3, 's24': .35, 's03': .25, 's02': .25, 's08': .3}
M.COL = dict(m='#ff9ed2', p='#8fe3ff', n='#c8ff7a', a='#ffe14d', t='#ffffff'); M.CLAVES = {'abuelo', 'contigo', 'tres', 'solo', 'rincón', 'llorando', 'cenar', 'gambas', 'edad', 'nadie', 'aquí', 'pido', 'traen', 'papá', 'perdónanos', 'menos', 'quién', 'pagad', 'catorce', 'feliz', 'marido'}; M.GR = M.grupos()
M.SUB = {n: (W / 2, y, 920) for n, y in dict(s01=1420, s02=1500, s03=1500, s04=1660, s06=1500, s07=1500, s08=1660, s09=1610, s10=1610, s11=1610, s12=1500, s13=1580, s14=1540, s15=1640, s16=1560, s18=1600, s19=1500, s20=1560, s21=1500, s22=300, s23=415, s24=1620, s25=1480, s26=1500).items()}
yy, xx = np.mgrid[:H, :W].astype(np.float32)
# ---------------------------------------------------------------- calle desenfocada que se aleja por las ventanillas
@lru_cache(1)
def trasera():
    a = lee(CAP + 's16/lejos.png')[..., :3]; a = cv2.resize(a, (270, 480), interpolation=cv2.INTER_AREA); a = cv2.GaussianBlur(a, (0, 0), 4.5); return a * np.float32([1.05, .95, .95])
_q = np.random.default_rng(12); LUZ = _q.random((64, 5)); PAL = np.float32([(.3, .62, 1), (.35, .8, 1), (.25, .45, 1), (.45, .95, .55), (1, .6, .35), (.4, .3, 1)])
def avance(t):   # metros recorridos: frena en seco al principio y al final
    if t < 5: return 6 * min(t, .45) - 6 * min(t, .45) ** 2 / .9
    if t < 30: return 11 * (t - 7.8)
    return 9 * (min(t, 41.95) - 38.9) + (0 if t < 41.95 else 9 * (min(.4, t - 41.95) - min(.4, t - 41.95) ** 2 / .8))
def calle(t):
    d = avance(t); z = 1.75 - .3 * (d % 40) / 40; b = trasera(); h, w = b.shape[:2]; cx, cy = w / 2, h * .52; A = np.float32([[z, 0, cx - z * cx], [0, z, cy - z * cy]]); o = cv2.warpAffine(b, A, (w, h), borderMode=cv2.BORDER_REFLECT)
    for a, hh, z0, c, g in LUZ:
        zz = 1.6 + (z0 * 26 + d) % 26; s_ = 1 if a > .5 else -1; x = cx + s_ * (2.1 + 2.2 * abs(a - .5)) * 235 / zz; y = cy - (.3 + 3.6 * hh) * 235 / zz; r = 5 + 26 / zz; al = min(1, (zz - 1.6) / 1.5) * min(1, (27.6 - zz) / 6) * (.35 + .5 * g)
        if -40 < x < w + 40 and -40 < y < h + 40: ca = o.copy(); cv2.circle(ca, (int(x * 8), int(y * 8)), int(r * 8), tuple(float(v) for v in PAL[int(c * 5.99)] * .95), -1, cv2.LINE_AA, 3); o = o * (1 - al) + ca * al
    return cv2.resize(cv2.GaussianBlur(o, (0, 0), 1.3), (W, H), interpolation=cv2.INTER_CUBIC)
def farolas(im, t):   # la luz de las farolas barre las caras mientras el coche se mueve
    d = avance(t); u = (d / 5.5) % 1; c = (1.35 - 1.7 * u) * W; g = np.exp(-((xx - c + (yy - H / 2) * .25) / (W * .24)) ** 2)[..., None]; return im * (.93 + g * np.float32([.18, .32, .46]))
# ---------------------------------------------------------------- nube del pensamiento, humo y confeti
@lru_cache(1)
def nube():
    m = np.zeros((H // 4, W // 4), np.float32); r = np.random.default_rng(4); w, h = W // 4, H // 4
    for i in range(60): a = i / 60 * math.tau; k = r.uniform(.94, 1.12); cv2.circle(m, (int(w / 2 + math.cos(a) * w * .64 * k), int(h * .5 + math.sin(a) * h * .58 * k)), int(r.uniform(30, 52)), 1, -1, cv2.LINE_AA)
    e = ((np.mgrid[:h, :w][1] - w / 2) / (w * .6)) ** 2 + ((np.mgrid[:h, :w][0] - h / 2) / (h * .55)) ** 2; m = np.maximum(m, (e > 1.08) * 1.0).astype(np.float32); return cv2.GaussianBlur(cv2.resize(m, (W + 80, H + 80)), (0, 0), 15)
def pensado(im, t):
    N = nube(); i, j = int(40 + 26 * math.sin(t * 2.1)), int(40 + 26 * math.cos(t * 1.7)); m = N[i:i + H, j:j + W, None]; s_ = cv2.GaussianBlur(cv2.resize(m, (W // 6, H // 6)), (0, 0), 5); so = cv2.resize(s_, (W, H))[..., None]; g = im @ np.float32([.114, .587, .299]); im = g[..., None] * np.float32([1.12, .98, .86]) * .62 + im * .38; return im * (1 - m) + m * (np.float32([1, .965, .93]) * (.9 + .1 * so))
def humo(im, t, n, X):
    I = info(n); cap = np.zeros((H // 4, W // 4), np.float32); fps = I['fps']; v = t - I['t0']
    for k, q in enumerate(I['cuadros']):
        e = v - k / fps
        if not 0 <= e < .75 or k % 2 or 'ptos' not in q or (n == 's05' and not .15 < k / fps < .95) or (n == 's16' and not k / fps > .93): continue
        for i, p in enumerate(q['ptos']):
            x, y = X(p); r = (26 + 150 * sale(e / .75)) * (.75 + .25 * math.sin(k * 7 + i * 3)); c = np.zeros_like(cap); cv2.circle(c, (int(x / 4 + 9 * math.sin(k * 5 + i)), int(y / 4 - e * 26)), int(r / 4), 1, -1, cv2.LINE_AA); cap = 1 - (1 - cap) * (1 - c * .16 * (1 - e / .75))
    cap = cv2.GaussianBlur(cap, (0, 0), 7); tx = .8 + .2 * cv2.resize(HUMO, (W // 4, H // 4)); a = cv2.resize(np.clip(cap * tx, 0, 1), (W, H))[..., None]; return im * (1 - a) + a * np.float32([.86, .84, .85])
_c = np.random.default_rng(21); CONF = _c.random((130, 8)); CPAL = [(.25, .3, .98), (.25, .8, 1), (.95, .55, .15), (.5, .85, .25), (.85, .3, .9), (.98, .98, .98)]
def confeti(im, t, estallidos=(), lluvia=0):
    o = im.copy(); hay = False
    def papelito(x, y, a, b, tam, c):
        ca, sa = math.cos(a), math.sin(a); w, h = tam, tam * .62 * abs(math.cos(b)) + 1; p = np.float32([(-w, -h), (w, -h), (w, h), (-w, h)]); p = p @ np.float32([[ca, sa], [-sa, ca]]) + (x, y); cv2.fillConvexPoly(o, (p * 8).astype(int), tuple(v * (.72 + .28 * abs(math.cos(b))) for v in CPAL[c]), cv2.LINE_AA, 3)
    for i, (a, b, c, d, e, f, g, h) in enumerate(CONF[:int(lluvia)]): y = ((b + t * (.16 + .16 * c)) % 1.15 - .08) * H; x = (a + .03 * math.sin(t * (1.5 + 2 * d) + 9 * e)) * W; papelito(x, y, t * (2 + 4 * f) + 6 * g, t * (4 + 5 * h) + 6 * a, 7 + 10 * d * d, i % 6); hay = True
    for t0 in estallidos:
        v = t - t0
        if 0 <= v < 1.9:
            for i, (a, b, c, d, e, f, g, h) in enumerate(CONF):
                s_ = 1 if i % 2 else -1; vx = -s_ * (120 + 1500 * a ** 1.2); vy = -(900 + 2300 * b); k = 1.5; q = (1 - math.exp(-k * v)) / k; x = (W / 2 + s_ * (W / 2 + 30)) + vx * q; y = H * .8 + vy * q + 520 * v * v; papelito(x, y, v * (3 + 8 * f) + 6 * g, v * (6 + 8 * h) + 6 * a, 8 + 12 * d * d, i % 6); hay = True
    return o if hay else im
# ---------------------------------------------------------------- escena
def escena(t):
    n, a, b = toma(t); I = info(n); z, dx, dy = camara(n, a, b, t); v = t - a; l = fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; c = fija(n, 'cerca'); el = W / l.shape[1]; zl = 1 + (z - 1) * .55 + .012
    if n == 's01' and v < .7: k = math.exp(-v * 6); dx += 26 * k * math.sin(v * 60); dy += 34 * k * math.cos(v * 47); z *= 1 + .1 * k
    if n == 's26' and t > 41.95: k = ease((t - 41.95) / .42); dy += 14 * k * math.sin(t * 60); z *= 1 + .16 * k * k
    if n == 's18' and v < .3: k = 1 - v / .3; dx += 20 * k * math.sin(v * 70); dy += 16 * k * math.cos(v * 61)
    if n == 's16' and v > 1.18: dy += 26 * math.exp(-(v - 1.18) * 9)
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy)
    if n in COCHE: im = calle(t)
    else: im = mover(l, 0, 0, el, zl, dx * .45, dy * .45, 0, cv2.BORDER_REPLICATE)[..., :3]
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); r = (X((x2, 0))[0] - x) * 1.25
        if r > 5 and -r < x < W + r and 0 < y < H + r: o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x / 4), int(y / 4)), (int(r / 4), max(1, int(r / 11))), 0, 0, 360, 1, -1, cv2.LINE_AA); im = im * (1 - .55 * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, r / 26)), (W, H))[..., None])
    if n == 's05' or n == 's16':   # sombra del coche en el asfalto
        p = np.float32([X(w) for w in q['ptos']]); o = np.zeros((H // 4, W // 4), np.float32); cv2.fillConvexPoly(o, cv2.convexHull((p / 4).astype(int)), .7); im = im * (1 - cv2.resize(cv2.GaussianBlur(o, (0, 0), 4), (W, H))[..., None])
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    if 'pantalla' in I: im = pantalla(im, [X(p) for p in I['pantalla']], v)
    if q['f']: m = muneco(n, q['f']); im = sobre(im, mover(m, q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    if n in COCHE: im = farolas(im, t)
    if n in ('s05', 's16'): im = humo(im, t, n, X)
    im = color(im if n in COCHE else polvo(im, t, n), n, t)
    if n in ('s07', 's08'): im = pensado(im, t)
    return im, n, a, b, v, q, X
def pantalla(im, pts, v):
    e = 'carta0' if v < .32 else 'carta1' if v < .8 else 'carta4'; a = tex(e).copy()
    for t0, (x, y) in ((.32, (.86, .25)), (.8, (.5, .903))):
        u = (v - t0) / .4
        if 0 <= u < 1: o = a.copy(); cv2.circle(o, (int(x * 620), int(y * 1314)), int(20 + 170 * sale(u)), (1, 1, 1), -1, cv2.LINE_AA); a = a * (1 - .45 * (1 - u)) + o * .45 * (1 - u)
    MM = cv2.getPerspectiveTransform(np.float32([(0, 0), (620, 0), (620, 1314), (0, 1314)]), np.float32(pts)); w_ = cv2.warpPerspective(a, MM, (W, H), flags=cv2.INTER_AREA); m = cv2.warpPerspective(np.ones((1314, 620, 1), np.float32), MM, (W, H), flags=cv2.INTER_LINEAR)[..., None]; return im * (1 - m) + w_ * m * .97
RO, AM, NE, BL = (225, 29, 46, 255), (255, 216, 50, 255), (17, 17, 17, 255), (255, 255, 255, 255)
def reloj(im, hora, txt, u, sal=1): im = pega(im, pildora(hora, 120, (17, 20, 30, 245), (255, 214, 90, 255), 28, 44, 18, 1, (255, 214, 90, 255)), W / 2, 225, bote(u) * sal); return pega(im, pildora(txt, 50, RO, BL, 18, 26, 14), W / 2, 345, bote(u - .35) * sal, 1, -.02)
def flecha(im, x, y, a, e):   # flecha gruesa que apunta a (x,y) desde arriba
    if e <= 0: return im
    p = np.float32([(0, 0), (-46, -58), (-19, -58), (-19, -150), (19, -150), (19, -58), (46, -58)]) * e; c, s_ = math.cos(a), math.sin(a); p = p @ np.float32([[c, s_], [-s_, c]]) + (x, y); o = im.copy(); cv2.polylines(o, [(p * 8).astype(int)], True, (.05, .05, .05), 20, cv2.LINE_AA, 3); cv2.fillPoly(o, [(p * 8).astype(int)], (.2, .85, 1), cv2.LINE_AA, 3); return o
def rotulos(im, n, a, b, v, q, X, t):
    if t < 4.4:
        s_ = 1 - ease((t - 4.22) / .16); p = 1 + .05 * math.exp(-t * 5) * math.sin(t * 26); im = pega(im, pildora('SE DEJAN AL ABUELO', 84, RO, BL, 28, 36, 20), W / 2, 215, s_ * p); im = pega(im, pildora('EN EL BAR… ¡EN NOCHEVIEJA!', 58, AM, NE, 20, 28, 16), W / 2, 338, s_ * p, 1, -.02)
    if n == 's04': u = (v - .15) / .28; x, y = X((.2 * info(n)['W'], .33 * info(n)['H'])); im = pega(im, pildora('AQUÍ IBA EL ABUELO', 64, AM, NE, 22, 30, 16), 400, 330, bote(u), 1, -.03); im = flecha(im, x, y + 10 * math.sin(t * 9), .1, bote(u - .3))
    if n == 's05': im = reloj(im, '23:52', 'FALTAN 8 MINUTOS', (v - .05) / .25)
    if n in ('s07', 's08'): im = pega(im, pildora('LO QUE SE IMAGINAN', 70, (38, 52, 96, 255), BL, 24, 34, 18), W / 2, 225, bote((t - 9.1) / .28) * (1 - ease((t - 12.5) / .12)), 1, -.015)
    if n in ('s09', 's10'): im = pega(im, pildora('LA REALIDAD', 112, RO, BL, 30, 44, 22, 1, None, ((225, 29, 46), (255, 122, 26))), W / 2, 225, bote((t - 12.75) / .25) * (1 + .03 * abs(math.sin((t - 12.65) * 2.15 * math.pi))) * (1 - ease((t - 15.9) / .15)), 1, -.03)
    if n == 's13' and v > .6:
        x, y = X(q['pto']); o = im.copy()
        for k in range(3):
            u = (v - .6 - k * .13) / .6
            if 0 < u < 1: cv2.circle(o, (int(x), int(y)), int(40 + 420 * sale(u)), (1, .85, .35), max(3, int(24 * (1 - u))), cv2.LINE_AA)
        im = im * .35 + o * .65
    if n == 's16': im = reloj(im, '23:58', 'FALTAN 2 MINUTOS', (v - .02) / .25)
    if n == 's24': im = pega(im, pildora('00:00', 170, (17, 20, 30, 245), (255, 214, 90, 255), 34, 54, 22, 1, (255, 214, 90, 255)), W / 2, 250, bote((v - .02) / .25) * (1 + .04 * abs(math.sin(v * 2.4 * math.pi))))
    if n == 's25' and t > 40.15: x, y = X((.285 * info(n)['W'], .665 * info(n)['H'])); im = pega(im, pildora('¿?', 90, AM, NE, 60, 30, 18), x, y, bote((t - 40.15) / .28) * (1 + .05 * math.sin(t * 9)), 1, .06 * math.sin(t * 7))
    return im
def cuadro(t):
    im, n, a, b, v, q, X = escena(t)
    if n in FIESTA or n == 's23': im = confeti(im, t, (12.62,) if n in ('s09', 's10') else (37.27,) if n == 's24' else (), {'s09': 30, 's10': 60, 's17': 60, 's24': 90, 's23': 22, 's15': 18}.get(n, 0))
    im = subtitulos(rotulos(im, n, a, b, v, q, X, t), t)
    if v < .07 and n in ('s09', 's24', 's15', 's18'): im = im + (1 - im) * .4 * (1 - v / .07)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
EF = [('frenazo', 0, .22), ('hit', 0, .1), ('boing', .3, .16), ('zas', 2.02, .2), ('zas', 3.2, .2), ('pop', 4.55, .4), ('tick', 5.0, .4), ('zas', 6.55, .3), ('derrape', 6.68, .5), ('motor', 6.75, .3), ('bocina', 7.35, .12), ('pop', 9.0, .25), ('chorro_corto', 10.45, .16), ('clink', 11.5, .3), ('rayado', 12.5, .35),
 ('petardo', 12.62, .3), ('matasuegras', 12.95, .3), ('murmullo3', 12.75, .45), ('murmullo2', 14.35, .45), ('matasuegras', 15.6, .25), ('copa1', 16.9, .2), ('clink', 17.3, .2), ('zas', 17.77, .2), ('tap', 20.3, .8), ('ding', 20.35, .5), ('tap', 21.27, .75), ('pop', 21.3, .35), ('tap', 21.75, .8), ('caja', 21.8, .3), ('zas', 22.3, .3), ('clink', 22.78, .3), ('copa2', 23.5, .2),
 ('motor', 23.87, .26), ('bocina', 24.1, .1), ('boing', 24.78, .2), ('hit', 25.02, .22), ('murmullo3', 25.1, .5), ('matasuegras', 25.5, .25), ('puerta', 26.47, .7), ('hit', 26.5, .35), ('rayado', 28.55, .5), ('grillo', 28.75, .4), ('pop', 29.0, .2), ('grillo', 31.85, .3), ('mordisco', 33.0, .25), ('papel', 33.55, .14), ('sello', 35.0, .4), ('papel', 35.08, .4), ('pop', 35.92, .3), ('pop', 36.02, .3), ('pop', 36.12, .3), ('pop', 36.22, .3), ('copa3', 36.3, .25), ('clink', 36.45, .25), ('riser', 36.35, .25),
 ('petardo', 37.22, .28), ('campanada', 37.25, .28), ('murmullo3', 37.3, .4), ('matasuegras', 37.75, .3), ('copa1', 38.1, .25), ('pop', 40.17, .35), ('tick', 41.45, .5), ('tick', 41.65, .5), ('latido', 41.8, .4), ('derrape', 42.0, .4)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', D + 'voces/abuelo.mp3', '-i', D + 'musica/abuelo_bar.mp3']; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', f'[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.62[m0]', '[m0][sc]sidechaincompress=threshold=0.04:ratio=3.2:attack=15:release=260[mus]']; et = '[voz][mus]'
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'{et}amix=inputs={len(ef)+2}:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(FIN * FPS)); c = [(x, min(x + 80, N)) for x in range(0, N, 80)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2])
