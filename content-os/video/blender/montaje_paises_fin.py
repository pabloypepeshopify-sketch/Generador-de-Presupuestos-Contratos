"""Montaje de «Fin de año en cada país»: capas de Cycles + dos tomas con cámara viva, banderas, contadores, nieve, golpes de cámara, subtítulos y sonido.
  python montaje_paises_fin.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['SALVA'] = os.environ['FIN'] = S = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/fin/')
sys.path.insert(0, AQ); import montaje as M; from montaje import *
FIN = 21.2; src = open(AQ + '/paises_fin.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('\nTOMAS = '):])]; T0 = {n: a for n, a, _ in TOMAS}
M.TOMAS = TOMAS; M.VOZ = VOZ = json.load(open(AQ + '/../voces/fin_de_ano_paises.json')); M.FRIO = set(); M.VAPOR = {}; M.SEMB = {}
cam = lambda z0, z1, x0=0, y0=0, x1=0, y1=0: (z0, z1, x0, y0, x1, y1)
M.CAM = dict(s02=cam(1.03, 1.13, 0, 0, 0, 20), s03=cam(1.02, 1.1, 0, 0, 0, -50), s04=cam(1.02, 1.08), s06=cam(1.02, 1.1), s07=cam(1.02, 1.12, 0, 0, 40, 30), s08=cam(1.02, 1.1, 0, 30, 0, 60), s09=cam(1.0, 1.05, 0, 20, 0, 20), s10=cam(1.03, 1.14, 0, 0, 0, 50), s11=cam(1.0, 1.1, 0, 0, 0, 30), s12=cam(1.04, 1.12), s13=cam(1.03, 1.3, 0, 10, 0, 130), s14=cam(1.0, 1.09, 0, 0, 0, 30), s15=cam(1.0, 1.0))
M.COL = dict(r='#ffe14d', m='#ff9a3d'); M.CLAVES = {'año…', 'país', 'silla', 'saltan', 'maleta', 'viajar', 'muñeco', 'malo', 'ciento', 'ocho', 'calma', 'españa', 'tarjeta', 'uvas', 'doce', 'caben'}; M.GR = M.grupos()
SUBY = dict(s02=1640, s03=1690, s04=1630, s05=1600, s06=1640, s07=1660, s08=1610, s09=1715, s10=1600, s11=1590, s12=1650, s13=1650, s14=1600, s15=1600); M.SUB = {n: (W / 2, y, 940) for n, y in SUBY.items()}
RO, NE, BL, AM = (225, 29, 46, 255), (17, 17, 17, 255), (255, 255, 255, 255), (255, 216, 50, 255); VE = (24, 150, 82, 255); RG = ((225, 29, 46), (255, 122, 26))
osc = lambda v, a, f, d: a * math.exp(-v * d) * math.sin(v * f) if v > 0 else 0
CAMP = [.02 + .132 * i + .14 for i in range(12)]   # cuándo entra cada uva en la boca
GOLPES = dict(s02=[(.3 + .22 * i, .22, 12) for i in range(5)] + [(1.5, .5, 9)], s03=[(.6, 1.1, 8), (.76, 1.5, 6)], s06=[(.46, .8, 6)], s07=[(1.02, .8, 7), (1.42, .4, 5)], s08=[(q, a, 5) for q, a in ((.52, 1.3), (1.2, .7), (1.52, .6), (1.74, .7), (1.9, .8), (2.04, .9), (2.16, 1.0))], s10=[(.26, .5, 8)], s11=[(.36, .35, 9)], s12=[(.2, 1.5, 7)], s13=[(c, .22, 14) for c in CAMP], s15=[(.0, .4, 6)])
# ---------------------------------------------------------------- escena
def temblor(n, v): k = max([a * math.exp(-(v - q) * d) for q, a, d in GOLPES.get(n, []) if v >= q] + [0]); return k, 22 * k * math.sin(v * 60), 28 * k * math.cos(v * 47)
@lru_cache(4)
def entero(f): return cv2.imread(f).astype(np.float32) / 255
def base(n, t):
    a, b = next((a, b) for m, a, b in TOMAS if m == n); I = M.info(n); v = t - a; k, sx, sy = temblor(n, v)
    if n in ('s01', 's05'):
        q = min(I['cuadros'], key=lambda q: abs(q['t'] - t - .5 / 30)); im = entero(M.CAP + n + '/' + q['f']); z = (1.0 if n == 's01' else 1.03) * (1 + .05 * k); im = mover(im, 0, 0, W / im.shape[1], z, sx, sy, 0, cv2.BORDER_REPLICATE)[..., :3]; return im, v, q, (lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2, (p[1] / I['H'] * H - H / 2) * z + H / 2)), I
    z, dx, dy = M.camara(n, a, b, t); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; j = 0
    for i, d in enumerate(I.get('fondos', [0])): j = i if t >= d else j
    l = M.fija(n, f"lejos{j or ''}"); l = M.fija(n, 'lejos') if l is None else l; c = M.fija(n, 'cerca'); dx += sx; dy += sy; z *= 1 + .05 * k; z = max(z, 1 + 2 * abs(dx) / W, 1 + 2 * abs(dy) / H)
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); im = mover(l, 0, 0, W / l.shape[1], z, dx, dy, 0, cv2.BORDER_REPLICATE)[..., :3]
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    ff = q['f']
    if ff and os.path.exists(M.CAP + n + '/' + ff): im = sobre(im, mover(M.muneco(n, ff), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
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
def rotulo(im, tx, tam, y, u, f=BL, c=NE, gr=None, giro=0, x=W / 2, esc=1): return pega(im, pildora(tx, tam, f, c, 26, 38, 20, 1, None, gr), x, y, bote(u) * esc, 1, giro)
_g = np.random.default_rng(5); CO = [(_g.uniform(0, 1), _g.uniform(0, 1), _g.uniform(.25, 1), _g.uniform(0, 6)) for _ in range(150)]
def nieve(im, t):   # copos en tres distancias
    o = np.zeros((H, W), np.float32)
    for x, y, e, f in CO: cy = ((y + t * (.1 + .22 * e)) % 1.08 - .04) * H; cx = (x * W + 40 * math.sin(t * 1.4 + f) * e + 60 * t * e) % (W + 40) - 20; cv2.circle(o, (int(cx), int(cy)), int(2 + 7 * e ** 3), .5 + .45 * (1 - e ** 2 * .5), -1, cv2.LINE_AA)
    o = cv2.GaussianBlur(o, (0, 0), 1.6)[..., None]; return im * (1 - o) + o * np.float32([1, .98, .95])
# ---------------------------------------------------------------- banderas y rótulos
FL = dict(DINAMARCA='dk', COLOMBIA='co', ECUADOR='ec', JAPÓN='jp', ESPAÑA='es')
@lru_cache(8)
def bandera(k):
    w, h = 300, 200; i = Image.new('RGBA', (w, h), (255, 255, 255, 255)); d = ImageDraw.Draw(i); B = lambda *y: [d.rectangle((0, a, w, b), fill=c) for a, b, c in y]
    if k == 'dk': d.rectangle((0, 0, w, h), fill=(200, 16, 46)); d.rectangle((92, 0, 122, h), fill='white'); d.rectangle((0, 85, w, 115), fill='white')
    if k in ('co', 'ec'): B((0, 100, (255, 209, 0)), (100, 150, (0, 48, 135)), (150, h, (206, 17, 38)))
    if k == 'ec': d.ellipse((126, 58, 174, 122), fill=(70, 150, 205), outline=(196, 150, 30), width=6); d.polygon([(134, 104), (150, 78), (166, 104)], fill=(250, 250, 250)); d.polygon([(104, 60), (150, 44), (196, 60), (172, 34), (150, 26), (128, 34)], fill=(50, 34, 24))
    if k == 'jp': d.ellipse((95, 45, 205, 155), fill=(188, 0, 45))
    if k == 'es': B((0, 50, (198, 11, 30)), (50, 150, (255, 196, 0)), (150, h, (198, 11, 30)))
    return np.asarray(i).astype(np.float32)[..., [2, 1, 0, 3]] / 255
def ondea(k, t):   # la bandera se mueve con el viento
    a = bandera(k); h, w = a.shape[:2]; A = np.zeros((h + 60, w + 12, 4), np.float32); xs = np.arange(w); y = 9 * np.sin(xs / w * 6.5 - t * 9) * (.35 + .65 * xs / w); m = np.float32(np.meshgrid(np.arange(w + 12), np.arange(h + 60)));  mx = m[0] - 6; my = m[1] - 30 - np.interp(mx, xs, y).astype(np.float32); A = cv2.remap(a, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0)); l = 1 + .16 * np.cos((m[0] - 6) / w * 6.5 - t * 9); A[..., :3] *= l[..., None]; return np.clip(A, 0, 1)
def pais(im, nom, t, t0, y=196):   # al saltar se encoge y se aparta
    ch = ease((t - 3.86) / .12) if nom == 'DINAMARCA' else 0; y -= 78 * ch
    u = (t - t0) / .2
    if u <= 0: return im
    p = pildora(nom, 104, BL, NE, 26, 40, 20); w = p.shape[1]; e = (1.9 - .9 * min(1, u * 1.3)) if u < .77 else 1 + osc(t - t0 - .15, .07, 26, 8) - .36 * ch; al = min(1, u * 2); tot = 190 + w; e *= min(1, 950 / tot); x0 = W / 2 - tot / 2; g = -.025; im = pega(im, p, W / 2 + (x0 + 190 + w / 2 - W / 2 - 6) * e, y, e, al, g); return pega(im, ondea(FL[nom], t), W / 2 + (x0 + 96 - W / 2) * e, y + 4, .72 * e, al, g)
def cifra(im, k, sub, x, y, e=1, f=RO, gr=RG): im = pega(im, pildora(str(k), 210, f, BL, 40, 54, 14, 1, None, gr), x, y, e, 1, -.03); return pega(im, pildora(sub, 60, NE, BL, 18, 26, 14), x, y + 170 * e, e, 1, .015) if sub else im
PA = [('DINAMARCA', 2.07, 5.1), ('COLOMBIA', 5.1, 8.62), ('ECUADOR', 8.62, 12.42), ('JAPÓN', 12.42, 15.47), ('ESPAÑA', 15.47, 17.13)]
def rotulos(im, n, v, q, X, t, I):
    if n == 's01': s_ = 1 if t < 1.9 else 1 - ease((t - 1.9) / .12); p = 1 + osc(t, .05, 22, 5); im = pega(im, pildora('FIN DE AÑO', 158, RO, BL, 34, 50, 20, 1, None, RG), W / 2, 236, s_ * p, 1, -.02) if s_ > .02 else im; im = pega(im, pildora('EN CADA PAÍS', 108, NE, BL, 28, 44, 20), W / 2, 420, s_ * p * bote(.75 + t * 1.5), 1, .012) if s_ > .02 else im
    for nom, a, b in PA: im = pais(im, nom, t, a + .02) if a <= t < b else im
    if n == 's03' and v >= .6: x, y = X(q['ptos'][0]) if q.get('ptos') else (W / 2, 1450); im = onda(im, x, y, (v - .6) / .4, (255, 240, 200), 620, 30); im = onda(im, x, y, (v - .76) / .4, (255, 200, 120), 460, 30)
    if n == 's07' and v >= 1.02 and q.get('ptos'): im = destello(im, *X(q['ptos'][0]), 620, (1, .62, .2), .75 * max(0, 1 - (v - 1.02) / .3))
    if n == 's06' and v >= .42 and q.get('ptos'): im = destello(im, *X(q['ptos'][0]), 760, (1, .6, .2), .85 * max(0, 1 - (v - .42) / .35))
    if n == 's08' and q.get('ptos'):
        x, y = X(q['ptos'][0])
        for g_ in (.52, 1.2, 1.74, 2.04):
            for k in range(3): im = onda(im, x, y, (v - g_ - .1 * k) / .6, (255, 226, 130), 900, 30)
        if v >= .52: k = 1 if v < 1.2 else sum(v >= q for q in (.52, 1.2, 1.52)) if v < 1.6 else int(4 + 57 * ((v - 1.6) / .6) ** 1.2); im = cifra(im, k, 'CAMPANADAS' if k > 1 else 'CAMPANADA', W / 2, 1290, bote((v - .52) / .2) * (1 + osc(v - 1.2, .1, 24, 7)))
    if n == 's09': k = min(108, int(61 + 47 * v / .55)); im = cifra(im, k, '', W - 226, 470, (1 + (osc(v - .55, .14, 24, 7))) * .82)
    if n == 's11':
        x, y = X(q['pto'])
        for k in range(3): im = onda(im, x + 40, y, (v - .36 - .11 * k) / .5, (110, 220, 255), 520, 24)
        im = destello(im, x + 160, y, 560, (.55, .85, 1), .6 * max(0, 1 - abs(v - .4) / .2))
    if n == 's12' and v >= .2 and q.get('ptos'): x, y = X(q['ptos'][0]); im = onda(im, x, y, (v - .2) / .4, (214, 240, 120), 620, 32)
    if n == 's13':
        k = sum(v >= c for c in CAMP)
        if k: d = v - CAMP[k - 1]; im = cifra(im, k, '¡Y OTRA!' if k < 12 else '¡LAS DOCE!', W / 2, 200, .92 * (1 + (osc(d, .16, 26, 9) if k < 12 else osc(d, .22, 22, 5))), VE if k < 12 else RO, None if k < 12 else RG)
    return im
def cuadro(t):
    n, a, b = M.toma(t); v = t - a; w = b - t; im, v, q, X, I = base(n, t); im = M.color(M.polvo(im, t, n), n, t)
    if n in ('s08', 's09'): im = nieve(im, t)
    if n in ('s02', 's04', 's06', 's08', 's10') and v < .13: d = 1 - v / .13; im = barrido(np.roll(im, int(320 * d * d * (1 if n != 's08' else -1)), 1), d)   # latigazo al cambiar de país
    if n in ('s01', 's04', 's05', 's07', 's09') and w < .1 and n != 's04': im = zoomblur(im, .3 * (1 - w / .1))
    if n in ('s05', 's13', 's14') and v < .14: im = zoomblur(im, .35 * (1 - v / .14))
    if n == 's11' and v < .1: im = zoomblur(im, .3 * (1 - v / .1), W * .4, H * .5)
    if n in ('s02', 's04', 's06', 's08', 's10', 's12') and v < .1: im = im + (1 - im) * .45 * (1 - v / .1)
    if n == 's15' and w < .1: im = zoomblur(im, .12 * (1 - w / .1))
    im = np.ascontiguousarray(im).astype(np.float32); im = rotulos(im, n, v, q, X, t, I); im = im if n == 's01' else M.subtitulos(im, t); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': from sonido_paises_fin import sonido; sonido(sys.argv[2], sys.argv[3], FIN, len(sys.argv) > 4)
    else:
        from sonido_paises_fin import sonido; N = int(round(FIN * FPS)); c = [(x, min(x + 40, N)) for x in range(0, N, 40)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2], FIN)
