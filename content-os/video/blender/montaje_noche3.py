"""Montaje de «7 noches para salvar este bar», parte 3: 44 personas, cada una con su nombre (piezas de montaje_noche2.py).
  python montaje_noche3.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['NOCHE2'] = S = os.environ.get('NOCHE3', '/tmp/claude-0/s/395794575478/scratchpad/noche3/')
sys.path.insert(0, AQ); import montaje_noche2 as B; from montaje_noche2 import *; from gente3 import AR, DR, MESERO, SERPIENTE
FIN = 31.0; src = open(AQ + '/noche3.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
V0 = json.load(open(AQ + '/../voces/siete_noches3.json')); [p.update(fin=min(p['fin'], 25.98)) for p in V0 if p['q'] == 'h' and p['t'] > 25]; [p.update(fin=18.2) for p in V0 if p['p'] == 'galleta!']; M.TOMAS = TOMAS; M.VOZ = [p for p in V0 if p['q'] != 'm']; M.FRIO = {'s10', 's11', 's12', 's13'}; M.VAPOR = {}
CAM = {n: (1.0, 1.1, 0, 0, 0, 0) for n, _, _ in TOMAS}; CAM.update(s01=(1.05, 1.16, 0, 0, 0, 0), s02=(1.0, 1.16, 0, 0, 0, 0), s10=(1.0, 1.1, 0, 0, 0, 0), s11=(1.02, 1.16, 0, 0, 0, 0), s13=(1.0, 1.1, 0, 0, 0, 0), s15=(1.0, 1.07, 0, 0, 0, 0)); M.CAM = CAM; M.SEMB = {'s08': .25}
M.COL = dict(a='#ffe14d', h='#ff8d7a', n='#8fe3ff'); M.CLAVES = {'nadie', 'música', 'latte', 'cola', 'maracuyá', 'curry', 'galleta', 'cuarenta', 'cuatro', 'cinco', 'cincuenta', 'seis', 'ayudas', 'tuya', 'pero'}; M.GR = M.grupos()
M.SUB = {n: (W / 2, y, 920) for n, y in dict(s01=1500, s02=1500, s04=1560, s06=1500, s07=1685, s08=1560, s09=1685, s10=1560, s11=1560, s12=1560, s13=1660, s15=1610).items()}
NA, VE, MO = ((235, 92, 20), (255, 160, 40)), ((12, 128, 74), (40, 186, 104)), ((104, 44, 190), (160, 92, 240)); GRS = (ROSA, AZUL, NA, VE, MO); GRIS = (17, 20, 30, 240); RJ2 = ((225, 29, 46), (255, 122, 26))
# ---------------------------------------------------------------- el bar lleno: panorámica en bucle
@lru_cache(8)
def pan(i): return cv2.resize(cv2.imread(CAP3 + f's03/m{i:03d}.jpg'), None, fx=1, fy=1).astype(np.float32) / 255
CAP3 = S + os.environ.get('CAP', 'cap') + '/'
def corta(n):   # nombres largos en dos líneas
    if len(n) <= 17: return (n,)
    p = n.split(' '); k = min(range(1, len(p)), key=lambda i: abs(len(' '.join(p[:i])) - len(' '.join(p[i:])))) if len(p) > 1 else 0; return (' '.join(p[:k]), ' '.join(p[k:])) if k else (n,)
@lru_cache(64)
def chapa(n, k, tam):
    L = corta(n); f = fte('Black', tam); w_ = int(max(f.getlength(l) for l in L)); m = 26; A, Al = w_ + 32 + 2 * m, int(tam * 1.12 * len(L)) + 18 + 2 * m; i = Image.new('RGBA', (A, Al), (0, 0, 0, 0)); d = ImageDraw.Draw(i); d.rounded_rectangle((m, m + 6, A - m, Al - m + 6), 16, fill=(0, 0, 0, 150)); i = i.filter(ImageFilter.GaussianBlur(7)); d = ImageDraw.Draw(i); c = tuple(int((a + b) / 2) for a, b in zip(*GRS[k % 5])) + (255,); d.rounded_rectangle((m, m, A - m, Al - m), 16, fill=c); d.polygon([(A / 2 - 13, Al - m - 2), (A / 2 + 13, Al - m - 2), (A / 2, Al - m + 15)], fill=c)
    for j, l in enumerate(L): d.text((A / 2, m + 9 + tam * 1.12 * (j + .5)), l, font=f, fill=(255, 255, 255, 255), anchor='mm')
    return a_np(i)
def lleno(t):
    n, a, b = M.toma(t); I = M.info('s03'); v = t - a; i = int(v * 15) % len(I['bucle']); g = pan(i); u = (v - .85) / (b - a - 1.6); u = min(1, max(0, u)); u = u * .8 + .2 * ease(u); k0 = W * I['W'] / 1242 / g.shape[1]; Z = 1.0 + .05 * (1 - sale(v / .3)); A = I['W'] / 1242 * W; x0 = -(A - W) * u; f = lambda x, y: (x * k0 * Z + (x0 - W / 2) * Z + W / 2, (y * k0 - H / 2) * Z + H / 2)
    ox, oy = f(0, 0); im = cv2.warpAffine(g, np.float32([[k0 * Z, 0, ox], [0, k0 * Z, oy]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); im = M.color(im, 's03', t); im = confeti(im, t, (a + .05,), 26); e = I['W'] / g.shape[1]; L = []
    for j, (nm, (x, y)) in enumerate(zip(I['nombres'], I['bucle'][i])): X_, Y_ = f(x / e, y / e); L.append((Y_, X_, nm, j))
    for y, x, nm, j in sorted(L):
        c_ = chapa(nm, (j * 2 + j // 5) % 5, 37 if y < 900 else 41); h_ = c_.shape[1] / 2 - 22; x = min(max(x, h_), W - h_) if -110 < x < W + 40 else x; en = min(1, (v - .05 - .25 * (x / W if v < .5 else 0)) / .25); im = pega(im, c_, x, y - 34, bote(en) * (.92 + .08 * (y > 900)))
    p = 1 + .05 * max(0, 1 - abs(t - 5.35) / .2); im = pega(im, pildora('EN ESTE BAR TIENE SILLA', 66, NE, BL, 22, 34, 18), W / 2, 176, bote(v / .22)); im = pega(im, pildora('TODO EL QUE COMENTE «YO»', 66, RO, BL, 24, 34, 20), W / 2, 296, bote((v - .12) / .25) * p, 1, -.015)
    k = int(round(2 + 42 * min(1, max(0, v - .3) / 4.2))); return pega(im, pildora(f'{k} DE 100 SILLAS', 76, GRIS if k < 44 else (20, 130, 66, 250), BL, 24, 36, 16), W / 2, 1668, bote((v - .15) / .25) * (1 + (.12 * math.exp(-(v - 4.5) * 5) if v > 4.5 else .015 * math.sin(v * 40))))
# ---------------------------------------------------------------- las demás tomas
def escena(t):
    n, a, b = M.toma(t); I = M.info(n); z, dx, dy = M.camara(n, a, b, t); v = t - a; l = M.fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; c = M.fija(n, 'cerca'); el = W / l.shape[1]; k = 0
    if n == 's10' and .15 < v < .7: k = math.exp(-(v - .15) * 7)
    if n == 's08' and .18 < v < .7: k = math.exp(-(v - .18) * 6) * .8
    if n == 's09' and .56 < v < .9: k = math.exp(-(v - .56) * 9) * .6
    if n == 's14' and v < .5: k = math.exp(-v * 7)
    if n == 's06' and .93 < v < 1.3: k = math.exp(-(v - .93) * 10) * .4
    if n == 's11': dy += 8 * abs(math.sin(v * 12.5)); z *= 1.01
    if k: dx += 24 * k * math.sin(v * 60); dy += 30 * k * math.cos(v * 47); z *= 1 + .06 * k
    if n in ('s04', 's05', 's07'): z *= 1 + .018 * abs(math.sin((t - 2.6) / (8 / 15) * math.pi))   # la cámara bota con la música
    z = max(z, 1 + 2 * abs(dx) / W, 1 + 2 * abs(dy) / H); X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); im = mover(l, 0, 0, el, z, dx, dy, 0, cv2.BORDER_REPLICATE)[..., :3]
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); r = (X((x2, 0))[0] - x) * 1.25
        if r > 5 and -r < x < W + r and 0 < y < H + r: o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x * 2), int(y * 2)), (int(r * 2), max(1, int(r / 1.4))), 0, 0, 360, 1, -1, cv2.LINE_AA, 3); im = im * (1 - .5 * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, r / 26)), (W, H))[..., None])
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    if q['f']: im = sobre(im, mover(M.muneco(n, q['f']), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    if n == 's08' and v < .9: f = max(0, 1 - abs(v - .38) / .4); im = im * (1 + np.float32([-.02, .1, .26]) * f)
    if n == 's02': f = ease((v - .15) / .45); im = np.clip(im, 0, 1) ** (1 + .38 * f)   # la luz de la alegría, sin quemar la cara
    im = M.color(M.polvo(im, t, n), n, t); return im, n, a, b, v, q, X
PIDE = dict(s04='PIDIÓ TOCAR SAXO Y PIANO', s05='PIDIÓ SER EL BARMAN', s06='PIDIÓ UN LATTE', s07='PIDIERON COLA Y TÉ DE MARACUYÁ', s08='PIDIÓ ESTAR CERCA DE LA COCINA', s09='PIDIERON GALLETITAS')
# toma: (nombre, cabeza, x, y, retraso, color, tamaño)
QUIEN = dict(s04=[('@mariangel_fer.15', 0, 370, 330, .05, ROSA, 58), ('@ferrann0902', 1, 775, 440, .35, NA, 52)], s05=[('@erikdetresnombres', 0, W / 2, 340, .05, AZUL, 66)], s06=[('@brandon_r308', 0, 330, 370, .05, NA, 56), ('Chap', 1, 880, 500, .5, MO, 76)],
 s07=[(MESERO, 0, W / 2, 330, .05, ROSA, 60), ('Bruno', 1, 220, 560, .3, AZUL, 64), ('Cayeelopez_01', 2, 830, 570, .95, NA, 52)], s08=[('@benjitaamaro15', 0, 350, 350, .05, VE, 56), ('@fqplanner', 1, 800, 480, .55, NA, 56)], s09=[('Mathi', 0, 215, 480, .05, NA, 66), ('Murciélago', 1, 850, 480, .15, MO, 58), (SERPIENTE, 2, 318, 335, .3, VE, 54)])
I14 = (.8, .33); info_ = lambda n: M.info(n)   # el sombrero de Andrés en la toma de la corbata
def rotulos(im, n, a, b, v, q, X, t):
    if n == 's01': im = pega(im, pildora('¡NO VA A VENIR', 112, NE, BL, 28, 40, 20), W / 2, 200, 1 + .05 * math.exp(-t * 6) * math.sin(t * 28)); im = pega(im, pildora('NADIE!', 190, RO, BL, 34, 56, 22), W / 2, 385, 1 + .08 * max(0, 1 - abs(t - .85) / .2), 1, -.02)
    if n in PIDE:
        im = pega(im, pildora(PIDE[n], 56 if len(PIDE[n]) < 27 else 50, BL, NE, 20, 30, 16), W / 2, 196, bote(v / .2))
        for nm, c, x, y, d, g, tam in QUIEN[n]: px, py = X(q['cab'][c]); im = tag(im, nm, x, y, px, py, (v - d) / .22, g, tam)
    if n == 's10' and v > 1.05: im = pega(im, pildora('44', 190, RO, BL, 34, 56, 18), W / 2, 215, bote((v - 1.05) / .25))
    if n == 's12': im = pega(im, pildora('QUEDAN 5 DÍAS', 108, RO, BL, 30, 44, 22), W / 2, 240, bote((v - .3) / .25), 1, -.015)
    if n == 's13': im = pega(im, pildora('FALTAN 56', 130, RO, BL, 30, 46, 22), W / 2, 250, bote((v - .55) / .25), 1, .015)
    if n == 's14': px, py = X((I14[0] * info_(n)['W'], I14[1] * info_(n)['H'])); im = tag(im, SERPIENTE, 640, 232, px, py, (v - .1) / .22, VE, 60)
    if n == 's15': p = 1 + .05 * max(0, math.sin((v - 1) * 8)) * (v > 1); im = pega(im, pildora('COMENTA «YO»', 118, RO, BL, 32, 46, 22), W / 2, 225, bote((v - .02) / .22) * p, 1, -.02); im = pega(im, pildora('Y PIDE LO QUE QUIERAS', 72, NE, BL, 24, 38, 18), W / 2, 390, bote((v - .2) / .25))
    return im
def cuadro(t):
    if M.toma(t)[0] == 's03': im = lleno(t); v = t - 2.6
    else:
        im, n, a, b, v, q, X = escena(t)
        if n in ('s04', 's05', 's14', 's15'): im = confeti(im, t, (), 14)
        im = rotulos(im, n, a, b, v, q, X, t); im = im if n == 's01' else M.subtitulos(im, t)
    if v < .07 and t > 1: im = im + (1 - im) * .4 * (1 - v / .07)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
EF = [('puerta', .0, .16), ('tap', .3, .16), ('tap', .62, .16), ('tap', .94, .16), ('derrape', 1.42, .1), ('ding', 1.62, .25), ('whoosh', 2.5, .3), ('petardo', 2.6, .3), ('murmullo3', 2.62, .4), ('matasuegras', 2.8, .16), ('murmullo2', 4.6, .28)] + [('pop', 2.95 + i * .3, .09) for i in range(14)] + [('ding', 7.1, .3), ('murmullo3', 6.6, .2),
 ('whoosh', 7.88, .2), ('whoosh', 9.63, .2), ('clink', 9.95, .2), ('clink', 10.15, .2), ('whoosh', 10.3, .14), ('clink', 10.57, .2), ('clink', 10.8, .2), ('whoosh', 10.98, .16), ('rueda', 11.25, .15), ('tap', 12.0, .4), ('ding', 12.05, .2), ('whoosh', 12.68, .16), ('whoosh', 12.87, .2), ('tap', 13.25, .35), ('whoosh', 13.62, .2), ('tap', 14.0, .35), ('trago', 14.4, .25), ('fuego', 14.98, .3), ('hit', 15.05, .2), ('ding', 16.32, .14),
 ('whoosh', 16.42, .16), ('zas', 16.85, .25), ('mordisco', 17.08, .7), ('boing', 17.12, .16), ('mordisco', 17.9, .3), ('puerta', 18.55, .8), ('hit', 18.72, .6), ('tap', 18.85, .35), ('tap', 19.15, .35), ('tap', 19.4, .3), ('latido', 20.2, .3), ('hit', 22.18, .1), ('latido', 23.95, .2), ('silbido', 25.2, .04), ('zas', 26.36, .5), ('boing', 26.5, .25), ('petardo', 26.44, .16), ('murmullo2', 26.6, .25), ('whoosh', 27.78, .2), ('pop', 27.87, .3), ('pop', 28.1, .3), ('ding', 30.25, .16)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', D + 'voces/siete_noches3.mp3', '-i', D + 'musica/noches3.mp3']; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', '[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.6[m0]']; et = ''
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},{"atrim=0:1.0,afade=t=out:st=0.6:d=0.4," if n == "fuego" else ""}adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'[m0]{et}amix=inputs={len(ef)+1}:normalize=0:duration=first,apad=whole_dur={FIN}[f0]'); f.append('[f0][sc]sidechaincompress=threshold=0.035:ratio=4:attack=10:release=220[f1]')
    f.append(f'[voz][f1]amix=inputs=2:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(FIN * FPS)); c = [(x, min(x + 60, N)) for x in range(0, N, 60)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2])
