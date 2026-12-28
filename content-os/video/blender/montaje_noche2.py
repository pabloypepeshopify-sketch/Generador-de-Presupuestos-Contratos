"""Montaje de «7 noches para salvar este bar», parte 2 (usa las piezas de montaje.py y montaje_abuelo.py).
  python montaje_noche2.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['ABUELO'] = S = os.environ.get('NOCHE2', '/tmp/claude-0/s/395794575478/scratchpad/noche2/')
sys.path.insert(0, AQ); import montaje_abuelo as MA; from montaje_abuelo import *
M = MA.M; FIN = 45.4; src = open(AQ + '/noche2.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
M.TOMAS, M.VAPOR = TOMAS, {}; M.VOZ = json.load(open(AQ + '/../voces/siete_noches2.json')); M.FRIO = {'s02', 's05', 's06', 's07', 's08', 's09', 's10', 's11', 's13', 's18'}
CAM = dict(s01=(1.06, 1.0, 0, 0, 0, 0), s02=(1.0, 1.32, 0, 0, 0, 150), s03=(1.0, 1.08, 0, 0, 0, 0), s04=(1.0, 1.13, 0, 0, 0, 10), s05=(1.0, 1.08, 0, 0, 0, 0), s06=(1.02, 1.12, 10, 0, -14, 0), s07=(1.12, 1.02, 0, 0, 0, 0), s08=(1.0, 1.12, 0, 0, 0, 0), s09=(1.0, 1.15, 0, 0, 0, -20), s10=(1.0, 1.13, 0, 0, 0, 0), s11=(1.0, 1.12, 0, 0, -14, 0), s12=(1.0, 1.14, 0, 0, 0, 0), s13=(1.16, 1.0, 0, 0, 0, 0), s14=(1.0, 1.1, 0, 0, 20, 0), s15=(1.0, 1.14, 0, 0, 0, 0), s16=(1.0, 1.12, 0, 0, 0, 0), s17=(1.0, 1.14, 0, 0, 0, 0), s18=(1.05, 1.16, 20, 0, 80, 0), s19=(1.0, 1.1, 0, 0, 0, 0)); M.CAM = MA.CAM = CAM
M.SEMB = MA.SEMB = {'s05': .5}; MA.COCHE = set(); M.COL = dict(a='#ffe14d', h='#ff8d7a', n='#ff9ed2'); M.CLAVES = {'cien', 'dos', 'gracias', 'seis', 'cerramos', 'venido', 'luz', 'carmen', 'alguien', 'aquí', 'otro', 'cierras', 'silla', '«yo»', 'siguiente'}; M.GR = M.grupos()
M.SUB = {n: (W / 2, y, 920) for n, y in dict(s01=1500, s02=1500, s03=1560, s04=1660, s07=1500, s08=1500, s09=1500, s10=1690, s11=1500, s12=1540, s13=1500, s15=1540, s16=1540, s19=1600).items()}
JU = {'s02', 's03', 's07', 's13', 's16', 's18', 's05', 's09', 's19'}   # se ve el suelo o un letrero: fondo y muñecos van a la vez
def escena(t):
    n, a, b = M.toma(t); I = M.info(n); z, dx, dy = M.camara(n, a, b, t); v = t - a; l = M.fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; c = M.fija(n, 'cerca'); el = W / l.shape[1]
    if n == 's05' and .16 < v < .8: k = math.exp(-(v - .16) * 7); dx += 24 * k * math.sin(v * 60); dy += 30 * k * math.cos(v * 47); z *= 1 + .05 * k
    if n == 's18' and v > .8: k = math.exp(-(v - .8) * 9); dy += 16 * k; z *= 1 + .03 * k
    z = max(z, 1 + 2 * abs(dx) / W, 1 + 2 * abs(dy) / H); zl = z if n in JU else 1 + (z - 1) * .55 + .012; pf = 1 if n in JU else .45
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); im = mover(l, 0, 0, el, zl, dx * pf, dy * pf, 0, cv2.BORDER_REPLICATE)[..., :3]
    def elipse(im, x, y, rx, ry, f, bl): o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x * 2), int(y * 2)), (max(1, int(rx * 2)), max(1, int(ry * 2))), 0, 0, 360, 1, -1, cv2.LINE_AA, 3); return im * (1 - f * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, bl)), (W, H))[..., None])
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); r = (X((x2, 0))[0] - x) * 1.25
        if r > 5 and -r < x < W + r and 0 < y < H + r: im = elipse(im, x, y, r, r / 2.75, .55, r / 26)
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    for x, y, x2, y2, alt in q.get('som', []): x, y = X((x, y)); a_, b_ = X((x2, y2)); rx = max(2, (a_ - x) * 1.12); im = elipse(im, x, y, rx, max(2, (b_ - y) * 1.25), .5 * max(0, 1 - alt * 3), max(2, rx / 34 + alt * 20))
    if q['f']: im = sobre(im, mover(M.muneco(n, q['f']), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    if n == 's04' and v > .8: im = humea(im, t, [X((p[0], p[1])) for p in q['som']], ease((v - .8) / .4))
    if n == 's12' and v < .75: im = apagada(im, v, X)
    im = M.polvo(im, t, n) if n != 's18' else im; im = M.color(im, n, t)
    if n == 's18': im = nieve(im, t)
    return im, n, a, b, v, q, X
def humea(im, t, ps, f):   # vapor de los dos cafés
    for k, (x, y) in enumerate(ps):
        w_, h_ = 130, 300; yy, xx = np.mgrid[:h_, :w_].astype(np.float32); u = yy / h_; hu = cv2.remap(M.HUMO, xx / w_ * 128 + 10 * np.sin(u * 7 + t * 1.6 + k), (yy / h_ * 150 + t * 46 + 60 * k) % 255, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); cx = .5 + .1 * np.sin(u * 5 - t * 1.4) * (1 - u); g = np.exp(-((xx / w_ - cx) / (.07 + .15 * (1 - u))) ** 2) * np.clip((1 - u) * 6, 0, 1) * np.clip(u * 1.7, 0, 1) ** 1.3; a = np.clip(.5 + .5 * hu, 0, 1) * g * .4 * f; X0, Y0 = int(x - w_ / 2), int(y - h_ - 58); x0, y0, x1, y1 = max(0, X0), max(0, Y0), min(W, X0 + w_), min(H, Y0 + h_)
        if x1 > x0 and y1 > y0: a = a[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0, None]; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - a) + a * np.float32([.93, .95, .97])
    return im
CLIC = .32
def apagada(im, v, X):   # antes del clic la lámpara está apagada; al encenderla da un latido de luz
    k = ease((v - CLIC) / .1); g = im @ np.float32([.114, .587, .299]); osc = np.minimum(g, .42)[..., None] * np.float32([.42, .3, .24]); osc = osc + im * .05; pico = 1 + .3 * math.exp(-((v - CLIC - .1) / .08) ** 2); return osc * (1 - k) + im * k * pico
_n = np.random.default_rng(8); COPOS = _n.random((150, 5))
def nieve(im, t):
    o = np.zeros((H // 2, W // 2), np.float32)
    for x, y, r, s_, f in COPOS: py = ((y + t * (.1 + .16 * r)) % 1.05) * H / 2; px = ((x + .025 * math.sin(t * (1 + s_) + 9 * f)) % 1) * W / 2; cv2.circle(o, (int(px * 8), int(py * 8)), int((1.2 + 3.6 * r * r) * 8), float(.45 + .5 * f), -1, cv2.LINE_AA, 3)
    o = cv2.GaussianBlur(o, (0, 0), .9); return im + (1 - im) * cv2.resize(o, (W, H))[..., None] * .8
# ---------------------------------------------------------------- rótulos
ROSA, AZUL = ((214, 32, 104), (255, 104, 140)), ((18, 92, 200), (36, 168, 236)); AR, DR = '@AprilGomez-r1d', '@Diego-d7q2o'
def tag(im, txt, x, y, px, py, u, gr, tam, sal=1):   # etiqueta grande con pico que señala a su dueño
    if u <= 0 or sal <= 0: return im
    e = bote(u) * sal; a = pildora(txt, tam, BL, BL, 26, 30, 18, 1, None, gr); h_ = (a.shape[0] - 80) / 2; m = (a.shape[1] - 80) / 2; bx = max(x - m + 70, min(x + m - 70, px)); col = tuple(c / 255 for c in tuple((p + r) / 2 for p, r in zip(*gr))[::-1]); im = pega(im, a, x, y, e)
    if e > .8: o = im.copy(); cv2.fillPoly(o, [(np.float32([(bx - 26, y + h_ - 4), (bx + 26, y + h_ - 4), (bx + (px - bx) * .3, y + h_ + 40)]) * 8).astype(int)], col, cv2.LINE_AA, 3); im = o
    return im
def contador(im, t):
    if not 22.55 <= t < 24.3: return im
    u = (t - 22.55) / .3; p = 1 + .04 * math.sin(max(0, t - 22.9) * 6) * math.exp(-max(0, t - 22.9)); im = pega(im, pildora('SILLAS LLENAS', 38, BL, NE, 16, 24, 10), W / 2, 176, bote(u)); return pega(im, pildora('2 / 100', 120, (17, 20, 30, 240), BL, 30, 48, 18), W / 2, 288, bote(u - .1) * p)
def rotulos(im, n, a, b, v, q, X, t):
    if t < 3.75:
        s_ = (1 - ease((t - 3.55) / .16)) * (1 + .05 * math.exp(-t * 5) * math.sin(t * 26)); im = pega(im, pildora('SOLO HAN', 118, NE, BL, 28, 42, 20), W / 2, 205, s_); im = pega(im, pildora('VENIDO 2', 158, RO, BL, 32, 46, 22), W / 2, 385, s_ * (1 + .06 * max(0, 1 - abs(t - 3.0) / .25)), 1, -.02)
    if n == 's03': (x, y), (x2, y2) = X(q['cab'][0]), X(q['cab'][1]); im = tag(im, AR, W / 2 - 78, 250, x, y, (v - .18) / .28, ROSA, 88); im = tag(im, DR, W / 2 + 110, 420, x2, y2, (v - 1.33) / .28, AZUL, 88)
    if n == 's07':
        for i, (t0, k, c) in enumerate(((.25, '1', RO), (.75, '2', RO))): x, y = X(q['cab'][i]); im = pega(im, pildora(k, 150, c, BL, 90, 52, 20), x, max(300, y - 130), bote((v - t0) / .24))
    if n == 's09' and v > 1.05 - .95: im = pega(im, pildora('QUEDAN 6 NOCHES', 92, RO, BL, 28, 40, 20), W / 2, 232, bote((v - .15) / .28), 1, -.015)
    if n == 's15' and v > .45:
        x, y = X(q['pto']); o = im.copy()
        for k in range(3):
            u = (v - .5 - k * .16) / .7
            if 0 < u < 1: cv2.circle(o, (int(x), int(y)), int(40 + 380 * sale(u)), (.35, .85, 1), max(3, int(20 * (1 - u))), cv2.LINE_AA)
        im = im * .45 + o * .55
    if n == 's14': im = pega(im, pildora('¡PEDIDO NUEVO!', 88, AM, NE, 26, 38, 20), W / 2, 200, bote((v - .12) / .26), 1, -.02)
    if n == 's16': (x, y), (x2, y2) = X(q['cab'][0]), X(q['cab'][1]); s_ = 1 - ease((v - 1.9) / .2); im = tag(im, AR, 310, 285, x, y, (v - .1) / .25, ROSA, 54, s_); im = tag(im, DR, 800, 400, x2, y2, (v - .25) / .25, AZUL, 54, s_)
    if n == 's19':
        p = 1 + .05 * max(0, math.sin((v - 2.1) * 7)) * (v > 2.1); im = pega(im, pildora('COMENTA «YO»', 140, RO, BL, 32, 46, 22), W / 2, 225, bote((v - .12) / .28) * p, 1, -.02); im = pega(im, pildora('Y SALES EN EL SIGUIENTE', 66, NE, BL, 24, 38, 18), W / 2, 385, bote((v - .3) / .28))
    return contador(im, t)
def cuadro(t):
    im, n, a, b, v, q, X = escena(t); im = M.subtitulos(rotulos(im, n, a, b, v, q, X, t), t)
    if v < .08 and n == 's05': im = im + (1 - im) * .35 * (1 - v / .08)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
EF = [('puerta', 0, .4), ('ding', .08, .22), ('zas', 1.42, .05), ('grillo', 2.2, .22), ('pop', 3.93, .35), ('pop', 5.08, .35), ('clink', 7.05, .4), ('clink', 7.17, .25), ('puerta', 9.1, .8), ('hit', 9.16, .4), ('copa2', 9.2, .12), ('tap', 10.72, .5), ('tap', 11.22, .5), ('sello', 11.85, .4), ('sello', 12.35, .4), ('papel', 15.25, .3), ('sello', 15.4, .25), ('latido', 18.5, .4), ('latido', 19.5, .4), ('latido', 20.9, .3), ('pop', 22.56, .18), ('tick', 24.6, 1.0), ('buzz', 24.64, .08), ('grillo', 28.7, .16), ('ding', 29.7, .6), ('ding', 29.88, .35), ('tap', 31.34, .7), ('ding', 31.38, .25), ('clink', 34.6, .2), ('papel', 38.85, .3), ('sello', 39.22, .5), ('hit', 39.24, .25), ('latido', 39.8, .4), ('pop', 40.72, .35), ('pop', 40.9, .2), ('ding', 42.75, .3)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', D + 'voces/siete_noches2.mp3', '-i', D + 'musica/noches2.mp3']; baja = "volume='0.5*(1-0.55*between(t,9.8,21.4))*(1-0.3*between(t,27.3,29.6))':eval=frame"
    f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', f'[2:a]aformat=sample_rates=44100:channel_layouts=stereo,{baja}[m0]', '[m0][sc]sidechaincompress=threshold=0.04:ratio=3.2:attack=15:release=300[mus]']; et = '[voz][mus]'
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'{et}amix=inputs={len(ef)+2}:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(FIN * FPS)); c = [(x, min(x + 80, N)) for x in range(0, N, 80)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2])
