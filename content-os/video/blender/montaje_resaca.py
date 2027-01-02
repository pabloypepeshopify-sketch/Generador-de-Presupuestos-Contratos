"""Montaje de «Resaca en 5 países»: capas de Cycles, las cinco banderas siempre arriba (marcador), baterías, golpes de cámara, subtítulos y sonido.
  python montaje_resaca.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['SALVA'] = os.environ['FIN'] = S = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/res/')
sys.path.insert(0, AQ); import montaje as M; from montaje import *; import montaje_paises_fin as F
from montaje_paises_fin import zoomblur, barrido, destello, onda, osc
FIN = 22.96; src = open(AQ + '/resaca_paises.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('\nTOMAS = '):])]
M.TOMAS = F.TOMAS = TOMAS; M.VOZ = VOZ = json.load(open(AQ + '/../voces/resaca_paises.json')); M.FRIO = set(); M.VAPOR = {}; M.SEMB = {}; cam = F.cam
M.CAM = dict(s01=cam(1.0, 1.07, 0, 0, 0, 10), s02=cam(1.02, 1.12, 0, 0, 0, 40), s03=cam(1.0, 1.1, 0, 0, 0, 30), s04=cam(1.02, 1.1, 0, 0, 0, 30), s05=cam(1.0, 1.16, 0, 0, 0, -40), s06=cam(1.02, 1.08), s07=cam(1.02, 1.1, 0, 0, 20, 20), s08=cam(1.02, 1.1, 0, 20, 0, -10), s09=cam(1.03, 1.1, 0, 34, 0, -50), s10=cam(1.05, 1.1, 0, 84, 0, 84), s11=cam(1.0, 1.09, 0, 0, -20, 20), s12=cam(1.06, 1.08, 0, 54, 0, 54), s13=cam(1.06, 1.1, 0, 108, 0, 104), s14=cam(1.0, 1.1, 0, 20, -40, 40))
M.COL = dict(r='#ffe14d', m='#ff9a3d', y='#ff9ed2', c='#8fe3ff'); M.CLAVES = {'resaca', 'país', 'chilaquiles', 'pican', 'cruda', 'pica', 'miso', 'almejas', 'silencio', 'caldo', 'costilla', 'todo', 'mijo', 'huevos', 'beicon', 'salchichas', 'alubias', 'españa', 'hables', 'tarjeta', 'churros', 'nadie', 'acostado', 'más'}; M.GR = M.grupos()
SUBY = dict(s01=1640, s02=1620, s03=1640, s04=1620, s05=1640, s06=1640, s07=1640, s08=1640, s09=1640, s10=1620, s11=1640, s12=1640, s13=1640, s14=1640); M.SUB = {n: (W / 2, y, 940) for n, y in SUBY.items()}
RO, NE, BL, AM, VE = (225, 29, 46, 255), (17, 17, 17, 255), (255, 255, 255, 255), (255, 216, 50, 255), (24, 150, 82, 255); RG = ((225, 29, 46), (255, 122, 26)); GV = ((20, 140, 80), (60, 200, 110))
TC, TB, TS, TCL, TF, TPL, TQ, TP, T2, TG = .2, 3.29, 4.63, 9.18, 12.76, 16.18, 18.67, 19.4, 20.66, 21.84   # golpe, bocado, explota, clac, cazuela vacía, plaf, toque, plato, móvil al chocolate, grito
F.GOLPES.clear(); F.GOLPES.update(s01=[(.2, 1.3, 7), (.42, .5, 9)], s02=[(.98, .5, 9)], s03=[(.35, .3, 6), (.78, 1.5, 5)], s05=[(1.16, 1.9, 4.2)], s06=[(.95, .3, 9)], s07=[(.12, .4, 9), (1.34, .7, 8)], s08=[(q, .3, 12) for q in (.8, .95, 1.12, 1.35, 1.55, 1.72, 1.9, 2.02, 2.2)], s09=[(.1, .35, 7), (.3, .35, 7), (.68, 1.7, 6)], s11=[(.36, .4, 9)], s12=[(.14, 1.1, 8)], s13=[(.6, .8, 8), (.68, .4, 8)], s14=[(.08, .9, 4), (.5, .9, 4)])
def sombra(im, p, X):
    x, y, x2, y2, alt = p; x, y = X((x, y)); a_, b_ = X((x2, y2)); rx, ry = max(2, (a_ - x) * 1.08), max(2, (b_ - y) * 1.15)
    if x - rx > W or x + rx < 0 or y - ry > H or alt > 1: return im
    o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x * 2), int(y * 2)), (int(rx * 2), int(ry * 2)), 0, 0, 360, 1, -1, cv2.LINE_AA, 3); return im * (1 - .36 * max(0, 1 - alt * .9) * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(2, rx / 30 + alt * 12)), (W, H))[..., None])
def base(n, t):   # todas las tomas van por capas: fondo + cerca + muñecos
    a, b = next((a, b) for m, a, b in TOMAS if m == n); I = M.info(n); v = t - a; k, sx, sy = F.temblor(n, v); z, dx, dy = M.camara(n, a, b, t); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, int((t - I['t0']) * I['fps'] + 1e-6)))]; l = M.fija(n, 'lejos'); c = M.fija(n, 'cerca'); dx += sx; dy += sy; z *= 1 + .05 * k; z = max(z, 1 + 2 * abs(dx) / W, 1 + 2 * abs(dy) / H)
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); im = mover(l, 0, 0, W / l.shape[1], z, dx, dy, 0, cv2.BORDER_REPLICATE)[..., :3]
    so = q.get('som', []); k_ = len(so) - dict(s01=4, s08=1, s12=2).get(n, 0)   # primero las del suelo; las de la mesa van encima de la capa de cerca
    for p in so[:k_]: im = sombra(im, p, X)
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    for p in so[k_:]: im = sombra(im, p, X)
    if q['f'] and os.path.exists(M.CAP + n + '/' + q['f']): im = sobre(im, mover(M.muneco(n, q['f']), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    return im, v, q, X, I
# ---------------------------------------------------------------- banderas
P5 = [('mx', 'MÉXICO', 'LA CRUDA', 2.31, 5.96), ('jp', 'JAPÓN', 'FUTSUKAYOI', 5.96, 9.82), ('co', 'COLOMBIA', 'EL GUAYABO', 9.82, 13.08), ('uk', 'INGLATERRA', 'HANGOVER', 13.08, 17.04), ('es', 'ESPAÑA', 'LA RESACA', 17.04, FIN)]
NOTA = [('5 s', 5.08, AM, NE), ('CASI', 9.5, BL, NE), ('30 s', 12.86, BL, NE), ('Zzz', 16.4, BL, NE), ('SIN DORMIR', 20.78, RO, BL)]   # lo que queda apuntado debajo de cada bandera
@lru_cache(8)
def bandera(k):
    if k in ('co', 'jp', 'es'): return F.bandera(k)
    w, h, e = 300, 200, 4; i = Image.new('RGBA', (w * e, h * e), (255, 255, 255, 255)); d = ImageDraw.Draw(i); R = lambda x0, y0, x1, y1, c: d.rectangle((x0 * e, y0 * e, x1 * e, y1 * e), fill=c)
    if k == 'uk': R(0, 80, w, 120, (206, 17, 38)); R(130, 0, 170, h, (206, 17, 38))   # cruz de San Jorge
    if k == 'mx':
        R(0, 0, 100, h, (0, 104, 71)); R(200, 0, w, h, (206, 17, 38)); el = lambda cx, cy, rx, ry, c: d.ellipse([(cx - rx) * e, (cy - ry) * e, (cx + rx) * e, (cy + ry) * e], fill=c); po = lambda P, c: d.polygon([(x * e, y * e) for x, y in P], fill=c)
        for s_ in (-1, 1): d.arc([(150 - 34) * e, (100 - 30) * e, (150 + 34) * e, (100 + 34) * e], 90 if s_ < 0 else 0, 180 if s_ < 0 else 90, fill=(40, 130, 70), width=6 * e)   # laurel
        el(150, 124, 20, 7, (70, 150, 160)); el(150, 112, 7, 12, (40, 130, 70)); el(138, 108, 5, 8, (40, 130, 70)); el(162, 108, 5, 8, (40, 130, 70))   # nopal sobre el lago
        el(150, 88, 10, 15, (120, 78, 40)); po([(156, 92), (186, 62), (184, 88), (160, 104)], (96, 60, 30)); po([(144, 92), (122, 66), (122, 90), (142, 104)], (96, 60, 30)); el(146, 70, 7, 7, (120, 78, 40)); po([(141, 68), (131, 73), (141, 75)], (240, 180, 40)); d.line([(x * e, y * e) for x, y in ((132, 73), (126, 82), (134, 92), (128, 102))], fill=(30, 140, 80), width=4 * e)   # águila y serpiente
    return np.asarray(i.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., [2, 1, 0, 3]] / 255
@lru_cache(64)
def _marco(k, q, sel):   # bandera que ondea, con borde blanco y sombra
    a = bandera(k); h, w = a.shape[:2]; f = q / 24 * math.tau; A, L = w + 60, h + 90; m = np.float32(np.meshgrid(np.arange(A), np.arange(L))); mx = m[0] - 30; y = 8 * np.sin(mx / w * 6.5 - f) * (.35 + .65 * np.clip(mx / w, 0, 1)); my = m[1] - 45 - y
    o = cv2.remap(a, mx, my.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0)); o[..., :3] *= (1 + .15 * np.cos(mx / w * 6.5 - f))[..., None]; g = 9 if not sel else 13; bo = ((mx > -g) & (mx < w + g) & (my > -g) & (my < h + g)).astype(np.float32); bo = cv2.GaussianBlur(bo, (0, 0), 1); so = np.roll(cv2.GaussianBlur(bo, (0, 0), 9), 8, 0) * .5
    c = np.float32([.2, .85, 1]) if sel else np.float32([1, 1, 1]); al = o[..., 3:]; rgb = np.clip(o[..., :3], 0, 1) + c * np.clip(bo[..., None] - al, 0, 1); ab = np.maximum(bo[..., None], al); return np.concatenate([rgb, ab + so[..., None] * (1 - ab)], 2).astype(np.float32)
ondea = lambda k, t, sel=False: _marco(k, int(t * 30) % 24, sel)
@lru_cache(260)
def _pila(p, tx, alto=92):   # batería: contorno, relleno del color que toca y el porcentaje encima
    e = 3; w, h = 250, alto; A, L = (w + 60) * e, (h + 50) * e; i = Image.new('RGBA', (A, L), (0, 0, 0, 0)); d = ImageDraw.Draw(i); B = lambda a, b, c_, d_: (a * e, b * e, c_ * e, d_ * e); d.rounded_rectangle(B(20, 26, 20 + w, 26 + h), 22 * e, fill=(0, 0, 0, 130)); i = i.filter(ImageFilter.GaussianBlur(8 * e)); d = ImageDraw.Draw(i)
    d.rounded_rectangle(B(20 + w - 4, 20 + h * .3, 20 + w + 16, 20 + h * .7), 6 * e, fill=(255, 255, 255, 255)); d.rounded_rectangle(B(20, 20, 20 + w, 20 + h), 22 * e, fill=(255, 255, 255, 255)); d.rounded_rectangle(B(28, 28, 12 + w, 12 + h), 15 * e, fill=(28, 28, 32, 255)); c = (232, 36, 48) if p < 25 else (255, 176, 32) if p < 70 else (40, 196, 92)
    if p > 0: d.rounded_rectangle(B(33, 33, 33 + max(16, (w - 26) * p / 100), 7 + h), 11 * e, fill=c)
    d.text(((20 + w / 2) * e, (20 + h / 2) * e), tx, font=fte('Black', int(h * .54 * e)), fill=(255, 255, 255, 255), anchor='mm', stroke_width=3 * e, stroke_fill=(17, 17, 17, 255)); return a_np(i.resize((A // e, L // e), Image.LANCZOS))
def bateria(t):   # (porcentaje, texto, temblor)
    K_ = lambda *P: float(np.interp(t, [a for a, _ in P], [b for _, b in P]))
    if t < 2.31: p = 1
    elif t < 5.96: p = K_((TB, 1), (TS, 30), (TS + .36, 100))
    elif t < 9.82: p = K_((6.3, 1), (9.1, 99), (TCL, 99), (TCL + .1, 1))
    elif t < 13.08: p = K_((11.5, 1), (TF, 100))
    elif t < 17.04: p = K_((13.9, 1), (15.45, 46), (TPL, 60), (TPL + .12, 0))
    else: p = K_((TP, 1), (TP + .3, 12), (T2, 12), (T2 + .25, 0))
    p = int(round(p)); return p, f'{p} %'
X5 = [W / 2 + (i - 2) * 190 for i in range(5)]
def marcador(im, t):   # las cinco banderas en fila: arriba del todo y la del país que toca, más grande
    for i, (k, *_r, a, b) in enumerate(P5):
        gana = i == 0 and t > 17.1; ac = ease((t - a) / .14) - ease((t - b) / .14) if a else 0; x = X5[i]; n, tn, f, c = NOTA[i] if not gana else ('1.º  5 s', 17.1, AM, NE); im = pega(im, ondea(k, t + i * .13, ac > .5), x, 184 + 4 * ac, .44 + .13 * ac + (osc(t - tn, .07, 24, 7) if t > tn else 0), 1)
        if t >= tn: u = (t - tn) / .2; im = pega(im, pildora(n, 38 if len(n) < 6 else 34 if gana else 30, f, c, 12, 16, 9), x, 262 + (8 if ac > .5 else 0), (1.9 - .9 * min(1, u * 1.3)) if u < .77 else 1 + osc(t - tn - .15, .1, 24, 8), min(1, u * 3), -.04)
        elif ac < .5: im = pega(im, pildora('?', 38, (17, 17, 17, 190), BL, 12, 18, 9, 0), x, 262)
    return im
def inicio(im, t, q, X):   # fotograma 0: título y las cinco banderas encima de las cabezas
    sa = ease((t - 2.03) / .27); g = 1 - sa; pu = 1 + osc(t - TC, .07, 26, 6)
    if g > .02:
        im = pega(im, pildora('RESACA', 168, RO, BL, 34, 52, 20, 1, None, RG), W / 2, 214 - 300 * sa, pu, g, -.02); im = pega(im, pildora('EN 5 PAÍSES', 96, NE, BL, 26, 40, 18), W / 2, 366 - 300 * sa, pu, g, .012); im = pega(im, pildora('¿QUIÉN REVIVE ANTES?', 58, AM, NE, 20, 30, 15), W / 2, 481 - 300 * sa, bote(.5 + t * 1.6) if t < .3 else 1 + .025 * math.sin(t * 7), g, -.012); im = pega(im, pildora('*en clave de humor', 27, (0, 0, 0, 120), BL, 10, 14, 7, 0), W / 2, 1838, 1, .85 * g)
    for i, (k, *_) in enumerate(P5):
        u = ease((t - 2.0 - .03 * i) / .22); x0 = W / 2 + (i - 2) * 211; y0 = 678 + 6 * math.sin(t * 5 + i) - (70 * max(0, math.sin((t - TC - .02 * i) * 9)) * math.exp(-(t - TC) * 3.2) if t > TC + .02 * i else 0); x = x0 * (1 - u) + X5[i] * u; y = y0 * (1 - u) + 184 * u; im = pega(im, ondea(k, t + i * .13), x, y, .58 * (1 - u) + .44 * u, 1, .03 * math.sin(t * 4 + i * 2) * (1 - u))
        if u < .9: im = pega(im, _pila(1, '1 %'), x, y - 98 * (1 - u), .52 * (1 - u) * (1 + .06 * max(0, math.sin(t * 9 + i))), 1 - u)
    if TC <= t < .95 and q.get('ptos'): x, y = X(q['ptos'][0]); u = (t - TC) / .75; im = onda(im, x, y, u * 1.5, (255, 255, 255), 560, 26); im = onda(im, x, y, u * 1.5 - .25, (255, 226, 90), 560, 22); im = pega(im, pildora('¡CLANG!', 150, AM, NE, 30, 44, 18), x - 20, y + 130, (1.8 - .8 * min(1, u * 7)) * (1 + osc(t - TC, .08, 30, 5)), min(1, (1 - u) * 6), -.07)
    return im
def rotulos(im, n, v, q, X, t):
    if n == 's01': return inicio(im, t, q, X)
    im = marcador(im, t)
    for i, (k, nom, pal, a, b) in enumerate(P5):
        if not a <= t < b: continue
        if k == 'es' and t > 20.0: nom = None   # en España el nombre se va cuando llega el plato
        d = t - a - .05; u = d / .2; fu = 1 if k != 'es' else 1 - ease((t - 18.2) / .12); p, tx = bateria(t); al = min(1, max(0, u * 2)) * fu
        if al <= .02: break
        e = (1.8 - .8 * min(1, u * 1.3)) if u < .77 else 1 + osc(d - .15, .06, 26, 8); pn = pildora(nom or '', 80, BL, NE, 22, 36, 15); im = pega(im, pn, W / 2, 363, e * min(1, 940 / pn.shape[1]), al, -.02); pw = pildora(pal, 50, AM, NE, 18, 26, 14); wp = pw.shape[1] - 80; A = wp + 16 + 196; u2 = (d - .1) / .2; e2 = bote(u2) if u2 > 0 else 0; x0 = W / 2 - A / 2; im = pega(im, pw, x0 + wp / 2, 470, e2, al, .012)
        te = 7 * max(0, 1 - abs(t - TCL - .25) / .35) * math.sin(t * 70) + (4 * math.sin(t * 60) if TS <= t < TS + .5 else 0); im = pega(im, _pila(p, tx), x0 + wp + 16 + 98 + te, 470, .78 * e2 * (1 + (osc(t - 5.0, .2, 22, 6) if k == 'mx' and t > 5 else osc(t - TF, .2, 22, 6) if k == 'co' and t > TF else 0)), al, 0)
    pt = X(q['ptos'][0]) if q.get('ptos') else (W / 2, 1000); cb = X(q['cab'][0]) if q.get('cab') else (W / 2, 800)
    if n == 's03': im = destello(im, cb[0], cb[1], 900, (1, .35, .1), .8 * max(0, 1 - (v - .78) / .4) if v >= .78 else .25 * max(0, (v - .3) / .48)); im = onda(im, *cb, (v - .78) / .45, (255, 150, 50), 820, 40); im = onda(im, *cb, (v - .88) / .45, (255, 226, 90), 820, 30)
    if n == 's05' and v >= TCL - 8.02:
        w = v - (TCL - 8.02)
        for j in range(5): im = onda(im, *pt, (w - .07 * j) / .55, (255, 255, 255) if j % 2 == 0 else (120, 190, 255), 1150, 44)
        im = pega(im, pildora('¡CLAC!', 62 + int(150 * min(1, w / .12)), NE, BL, 30, 40, 18), W / 2, 1390, (1 + osc(w, .16, 34, 5)), min(1, max(0, (.62 - w) / .1)), .05 * math.sin(w * 50) * math.exp(-w * 4))
    if n == 's09' and v >= .68:
        im = onda(im, *pt, (v - .68) / .4, (255, 150, 70), 700, 34)
        if len(q['ptos']) > 2:   # la pompa del ronquido, pintada encima
            bx, by = X(q['ptos'][1]); R_ = abs(X(q['ptos'][2])[0] - bx)
            if R_ > 6:
                d = np.hypot(M._xx - bx, M._yy - by) / R_; al = np.where(d < 1, .16 + .5 * np.clip(d, 0, 1) ** 5, 0) * np.clip((1.0 - d) * R_ / 2, 0, 1); g = np.exp(-((M._xx - bx + R_ * .38) ** 2 + (M._yy - by + R_ * .4) ** 2) / (R_ * .17) ** 2) * (d < 1) + .5 * np.exp(-((M._xx - bx - R_ * .45) ** 2 + (M._yy - by - R_ * .42) ** 2) / (R_ * .12) ** 2) * (d < 1); im = im * (1 - al[..., None]) + np.float32([1, .96, .9]) * al[..., None]; im = np.clip(im + .95 * g[..., None], 0, 1).astype(np.float32)
        for j in range(4):
            u = (v - .82 - .2 * j) / .8
            if 0 < u < 1: im = pega(im, pildora('Z', 74 + 26 * (j % 2), (0, 0, 0, 0), BL, 2, 4, 4, 0), pt[0] + 150 + 130 * u + 36 * math.sin(u * 7 + j), pt[1] - 330 - 300 * u, .6 + .7 * u, min(1, (1 - u) * 3, u * 6), .25 * math.sin(u * 6))
    if n == 's11':
        for j in range(3): im = onda(im, pt[0] + 10, pt[1], (v - .36 - .11 * j) / .5, (110, 220, 255), 520, 24)
        im = destello(im, pt[0] + 90, pt[1], 560, (.55, .85, 1), .55 * max(0, 1 - abs(v - .4) / .2))
    if n == 's12': im = onda(im, *pt, (v - .14) / .4, (255, 226, 150), 720, 32)
    if n == 's13' and v > 1.12 and len(q['ptos']) > 1: u = (v - 1.12) / .18; x, y = X(q['ptos'][1]); im = pega(im, _pila(0, '0 %'), min(W - 150, x + 20), y - 215, bote(u) * .9, 1, .05 * math.sin(t * 40) * math.exp(-(v - 1.12) * 4))
    if n == 's13': im = onda(im, *pt, (v - .6) / .45, (190, 110, 60), 460, 34); im = onda(im, *pt, (v - .68) / .45, (255, 226, 150), 460, 22)
    if n == 's14':
        for g_ in (.06, .2, .46, .6, .74): im = onda(im, *pt, (v - g_) / .5, (255, 236, 120), 1000, 40)
    return im
def cuadro(t):
    n, a, b = M.toma(t); v = t - a; w = b - t; im, v, q, X, I = base(n, t); im = M.color(M.polvo(im, t, n), n, t)
    if n in ('s02', 's04', 's06', 's08', 's10') and v < .13: d = 1 - v / .13; im = barrido(np.roll(im, int(320 * d * d * (1 if n in ('s02', 's06', 's10') else -1)), 1), d)   # latigazo al cambiar de país
    if n in ('s02', 's06', 's08', 's12') and w < .09: im = zoomblur(im, .3 * (1 - w / .09))
    if n in ('s03', 's05', 's07', 's09', 's13') and v < .13: im = zoomblur(im, .32 * (1 - v / .13))
    if n == 's11' and v < .1: im = zoomblur(im, .3 * (1 - v / .1), W * .4, H * .5)
    if n in ('s02', 's04', 's06', 's08', 's10', 's12', 's14') and v < .1: im = im + (1 - im) * .45 * (1 - v / .1)
    if n == 's05' and v >= 1.16: k = math.exp(-(v - 1.16) * 7); im = zoomblur(im, .2 * k, W / 2, H * .6); im = im * (1 - .35 * k * (math.sin(v * 90) > 0))
    if n == 's14': k = max(0, 1 - v / .5); im = zoomblur(im, .05 * k * (1 + math.sin(v * 80))); im = zoomblur(im, .35 * (1 - w / .12)) if w < .12 else im
    im = np.ascontiguousarray(im).astype(np.float32); im = rotulos(im, n, v, q, X, t); im = M.subtitulos(im, t); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': from sonido_resaca import sonido; sonido(sys.argv[2], sys.argv[3], FIN, len(sys.argv) > 4)
    else:
        from sonido_resaca import sonido; N = int(round(FIN * FPS)); c = [(x, min(x + 40, N)) for x in range(0, N, 40)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2], FIN)
