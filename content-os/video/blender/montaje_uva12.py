"""Montaje de «No te comas la última uva», parte 1 (usa las piezas de montaje.py y montaje_abuelo.py).
  python montaje_uva12.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['ABUELO'] = S = os.environ.get('UVA12', '/tmp/claude-0/s/395794575478/scratchpad/uva12/')
sys.path.insert(0, AQ); import montaje_abuelo as MA; from montaje_abuelo import *
M = MA.M; FIN = 40.0; src = open(AQ + '/uva12.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
V0 = json.load(open(AQ + '/../voces/ultima_uva1.json')); M.TOMAS, M.VAPOR, M.FRIO = TOMAS, {}, set(); M.VOZ = [p for p in V0 if p['q'] != 'z' and not 34.3 < p['t'] < 36.6]   # lo que lee en el móvil y las dos opciones ya van escritas en grande
FIESTA = {'s03', 's06', 's15', 's18'}; MSG = {'s02': 1, 's05': 2, 's11': 3}; HIELO = 33.5
CAM = dict(s01=(1.14, 1.0, 0, 0, 0, 0), s02=(1.02, 1.16, 0, 0, 0, 0), s03=(1.0, 1.12, 0, 0, -20, -10), s04=(1.0, 1.13, 0, 0, 0, 10), s05=(1.0, 1.08, 0, 0, 0, 0), s06=(1.02, 1.16, 0, 0, 0, 0), s07=(1.12, 1.02, 0, 0, 0, 0), s08=(1.05, 1.16, 20, 0, -30, 10), s09=(1.0, 1.12, 0, 0, 0, 0), s10=(1.02, 1.12, 0, 0, 0, 0), s11=(1.02, 1.14, 0, 0, 0, 0), s12=(1.0, 1.2, 0, 0, 0, 30), s13=(1.14, 1.3, 0, -40, -30, -130), s14=(1.0, 1.08, 0, 0, 0, 0), s15=(1.1, 1.0, 0, 0, 0, 0), s16=(1.0, 1.14, 0, 0, 0, -50), s17=(1.0, 1.12, 0, 0, 0, 0), s18=(1.3, 1.16, 0, 60, 0, 40), s19=(1.1, 1.24, 0, 0, 0, 20), s20=(1.12, 1.24, -58, 0, -80, 14)); M.CAM = MA.CAM = CAM
M.SEMB = MA.SEMB = {'s01': .5, 's10': .35, 's15': .25, 's18': .35, 's12': .12}; MA.COCHE = set()
M.COL = dict(n='#ffe14d', h='#8fe3ff', y='#ff9ed2', t='#ffffff'); M.CLAVES = {'quién', 'esto', 'aquí', 'cava', 'publicidad', 'cariño', 'última', 'uva', 'acabó', 'abuela', 'madre', 'eso', 'nada', 'croqueta', 'grande', 'final', 'empiezan', 'hago'}; M.GR = M.grupos()
M.SUB = {n: (W / 2, y, 920) for n, y in dict(s01=1590, s03=1610, s04=1560, s06=1500, s08=1500, s09=1540, s12=1500, s14=1500, s15=1540, s16=1240, s18=1560, s20=1228).items()}
def grieta(im, k): g = im @ np.float32([.114, .587, .299]); return (g[..., None] * np.float32([1.12, 1.0, .86]) * .86 + .015) * k + im * (1 - k)   # todo se queda helado
def escena(t):
    n, a, b = M.toma(t); I = M.info(n); z, dx, dy = M.camara(n, a, b, t); v = t - a; l = M.fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; c = M.fija(n, 'cerca'); el = W / l.shape[1]; zl = 1 + (z - 1) * .55 + .012
    if n == 's01' and v < .6: k = math.exp(-v * 7); dx += 22 * k * math.sin(v * 60); dy += 28 * k * math.cos(v * 47); z *= 1 + .06 * k
    if n in MSG and v < .42: k = 1 - v / .42; dx += 13 * k * math.sin(v * 190)
    if n == 's13' and v > 1.0: dy += 18 * math.exp(-(v - 1.0) * 14)
    if n == 's18' and v > 1.9: z *= 1 + .05 * ease((v - 1.9) / .2)
    if n == 's20' and t > 39.4: k = ease((t - 39.4) / .6); z *= 1 + .1 * k * k; dy += 5 * k * math.sin(t * 57)
    if n in ('s08', 's13', 's18', 's19', 's20'): zl = z   # se ve el suelo: si el fondo va a otro ritmo, los pies flotan
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); pf = 1 if zl == z else .45
    im = mover(l, 0, 0, el, zl, dx * pf, dy * pf, 0, cv2.BORDER_REPLICATE)[..., :3]
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); r = (X((x2, 0))[0] - x) * 1.25
        if r > 5 and -r < x < W + r and 0 < y < H + r: o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x / 4), int(y / 4)), (int(r / 4), max(1, int(r / 11))), 0, 0, 360, 1, -1, cv2.LINE_AA); im = im * (1 - .55 * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, r / 26)), (W, H))[..., None])
    def suelta(im):
        for x, y, x2, y2, alt in q.get('som', []):   # sombra de contacto de lo que se mueve suelto (plato, cajita)
            x, y = X((x, y)); a_, b_ = X((x2, y2)); rx, ry = max(2, (a_ - x) * 1.12), max(2, (b_ - y) * 1.25); o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x * 2), int(y * 2)), (int(rx * 2), int(ry * 2)), 0, 0, 360, 1, -1, cv2.LINE_AA, 3); im = im * (1 - .5 * max(0, 1 - alt * 1.6) * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(2, rx / 34 + alt * 20)), (W, H))[..., None])
        return im
    hielo = ease((t - HIELO) / .3) if n == 's19' else 1 if n == 's20' else 0
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    im = suelta(im)
    if hielo: im = confeti(grieta(im, hielo * .82), 33.45, (32.95,), 70)
    if n == 's20': p = M.info('p20')['cuadros'][min(len(I['cuadros']) - 1, iq)]; m = mover(M.muneco('p20', p['f']), p['x'] * W, p['y'] * H, W / p['w'], z, dx, dy, 1).copy(); m[..., :3] = grieta(m[..., :3], .82) * np.clip(m[..., 3:] * 9, 0, 1); im = sobre(im, m)   # la abuela, helada… menos los ojos
    if q['f']: im = sobre(im, mover(M.muneco(n, q['f']), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    if n in MSG: im = tapa_movil(im, I, X, n, t, v)
    im = M.color(im if hielo else M.polvo(im, t, n), n, t); return im, n, a, b, v, q, X
def palabras(n, t): i = MSG[n]; w = [p for p in V0 if p['q'] == 'z' and {1: 1.6, 2: 8.35, 3: 19.45}[i] <= p['t'] < {1: 4.1, 2: 11.4, 3: 22.6}[i]]; return i, sum(t >= p['t'] - .04 for p in w)
def tapa_movil(im, I, X, n, t, v):
    """La pantalla, nítida: el mensaje se escribe al ritmo de la voz. La mano va por detrás del móvil y el resto no lo pisa."""
    i, k = palabras(n, t); a = M.tex(f'msg{i}_{k}'); e = max(0, 1 - v / .25)
    if e: a = a * (1 - .5 * e) + .5 * e
    MM = cv2.getPerspectiveTransform(np.float32([(0, 0), (620, 0), (620, 1314), (0, 1314)]), np.float32([X(p) for p in I['pantalla']])); w_ = cv2.warpPerspective(a, MM, (W, H), flags=cv2.INTER_AREA); m = cv2.warpPerspective(np.ones((1314, 620, 1), np.float32), MM, (W, H), flags=cv2.INTER_LINEAR)[..., None]; return im * (1 - m) + w_ * m * .97
def destello(im, x, y, u, r=190):   # brillo en cruz de la uva grande
    if not 0 < u < 1: return im
    k = math.sin(math.pi * u); o = np.zeros((H // 2, W // 2), np.float32); c = (int(x / 2 * 8), int(y / 2 * 8)); g = u * 1.2
    for j in range(4): d = g + j * math.pi / 2; L = r * k * (1 if j % 2 == 0 else .7) / 2; p = np.float32([(math.cos(d) * L, math.sin(d) * L), (math.cos(d + .8) * L * .1, math.sin(d + .8) * L * .1), (0, 0), (math.cos(d - .8) * L * .1, math.sin(d - .8) * L * .1)]) + (x / 2, y / 2); cv2.fillPoly(o, [(p * 8).astype(int)], 1, cv2.LINE_AA, 3)
    o = np.maximum(o, cv2.GaussianBlur(o, (0, 0), 14) * 1.6); return im + (1 - im) * np.clip(cv2.resize(o, (W, H)), 0, 1)[..., None] * np.float32([.8, 1, .97])
def hora(im, h, u, x=W / 2, y=225, tam=112, frio=0, sal=1): c = (150, 215, 255, 255) if frio else (255, 214, 90, 255); return pega(im, pildora(h, tam, (17, 20, 30, 245), c, 28, 44, 18, 1, c), x, y, bote(u) * sal)
def panel(im, letra, txt, y, t0, t, col):
    u = (t - t0) / .28
    if u <= 0: return im
    p = 1 + .035 * max(0, math.sin((t - t0) * 5.2 + (0 if letra == 'A' else math.pi))); x = W / 2 - 25; a = pildora(txt, 66, (255, 255, 255, 250), NE, 26, 40, 24); w_ = a.shape[1] - 80; e = min(1, 700 / w_) * bote(u) * p; im = pega(im, a, x + 62, y, e); return pega(im, pildora(letra, 92, col, BL, 60, 34, 16), x + 62 - w_ * e / 2 - 42, y, bote(u - .15) * p, 1, -.05)
def rotulos(im, n, a, b, v, q, X, t):
    if n == 's01':
        s_ = (1 - ease((t - 1.46) / .14)) * (1 + .05 * math.exp(-t * 5) * math.sin(t * 26)); im = pega(im, pildora('NO TE COMAS', 104, (17, 17, 17, 255), BL, 28, 40, 20), W / 2, 215, s_); im = pega(im, pildora('LA ÚLTIMA UVA', 108, RO, BL, 28, 40, 20), W / 2, 372, s_, 1, -.02)
    if n == 's03': im = pega(hora(im, '23:57', (v - .02) / .25, tam=104), pildora('FALTAN 3 MINUTOS', 48, RO, BL, 18, 26, 14), W / 2, 338, bote((v - .3) / .25), 1, -.02)
    if n == 's03' and v > .9:
        x, y = X(q['pto']); o = im.copy()
        for k in range(3):
            u = (v - .95 - k * .13) / .6
            if 0 < u < 1: cv2.circle(o, (int(x), int(y)), int(40 + 380 * sale(u)), (.35, .85, 1), max(3, int(22 * (1 - u))), cv2.LINE_AA)
        im = im * .4 + o * .6
    if n == 's12': im = pega(hora(im, '23:58', (v - .02) / .25, tam=104), pildora('FALTAN 2 MINUTOS', 48, RO, BL, 18, 26, 14), W / 2, 338, bote((v - .3) / .25), 1, -.02)
    if n in ('s16', 's17'): x, y = X(q['ptos'][0]); [(im := destello(im, x, y, (v - t0) / .75, 260)) for t0 in ((.35, 1.35, 1.95) if n == 's16' else (.12,))]
    if n == 's18': im = hora(im, '23:59:%02d' % min(59, 50 + int(v / .21)), (v - .02) / .2, tam=120)
    if n in ('s19', 's20'): j = 5 * math.sin(t * 61) * (t % 1 < .3); im = hora(im, '23:59:59', 1, W / 2 + j, tam=120, frio=1); im = panel(im, 'A', 'SE LO CUENTA', 1355, 34.36, t, RO); im = panel(im, 'B', 'LE CAMBIA EL PLATO', 1515, 35.52, t, (24, 110, 214, 255))
    return im
def cuadro(t):
    im, n, a, b, v, q, X = escena(t)
    if n in FIESTA: im = confeti(im, t, (31.5, 32.95) if n == 's18' else (), {'s18': 60}.get(n, 14))
    im = M.subtitulos(rotulos(im, n, a, b, v, q, X, t), t)
    if v < .08 and n in ('s18', 's19'): im = im + (1 - im) * (.4 if n == 's18' else .8) * (1 - v / .08)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
EF = [('zas', 0, .2), ('buzz', 0, .1), ('boing', .32, .14), ('clink', .2, .2), ('zas', 1.55, .25), ('buzz', 1.6, .2), ('zas', 4.05, .2), ('murmullo2', 4.1, .3), ('tap', 5.02, .7), ('ding', 5.05, .4), ('murmullo2', 6.35, .22), ('copa1', 7.9, .12), ('buzz', 8.36, .4), ('zas', 9.75, .2), ('pop', 10.25, .25), ('zas', 11.3, .2), ('murmullo2', 11.35, .22), ('trago', 12.8, .4), ('whoosh', 12.98, .3), ('papel', 14.35, .25), ('papel', 14.75, .2), ('zas', 16.3, .15), ('hit', 17.15, .25), ('papel', 18.62, .3), ('buzz', 19.46, .4), ('latido', 19.5, .3), ('latido', 20.55, .22), ('whoosh', 21.2, .1), ('silbido', 21.45, .12), ('hit', 22.5, .25),
 ('pop', 24.12, .3), ('tap', 24.47, .9), ('tap', 24.71, .6), ('tap', 24.86, .35), ('hit', 24.94, .3), ('boing', 26.15, .16), ('murmullo2', 26.1, .22), ('rueda', 28.1, .12), ('ding', 28.22, .3), ('ding', 29.27, .3), ('ding', 30.7, .4), ('trago', 30.95, .7), ('petardo', 31.42, .25), ('murmullo3', 31.4, .5), ('matasuegras', 31.6, .3), ('matasuegras', 32.6, .22), ('redoble', 32.3, .25), ('riser', 32.4, .25), ('rayado', 33.42, .35), ('hit', 33.5, .4), ('pop', 34.36, .3), ('pop', 35.5, .28), ('latido', 36.9, .5), ('latido', 37.9, .5), ('latido', 38.6, .55), ('latido', 39.2, .6), ('tick', 38.9, .3), ('tick', 39.4, .35), ('tick', 39.7, .4)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', D + 'voces/ultima_uva1.mp3', '-i', D + 'musica/ultima_uva.mp3']; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', '[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.6[m0]', '[m0][sc]sidechaincompress=threshold=0.04:ratio=3.2:attack=15:release=260[mus]']; et = '[voz][mus]'
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},{"atrim=0:%.2f,afade=t=out:st=%.2f:d=0.05," % (HIELO - t, max(0, HIELO - t - .05)) if t < HIELO - .1 and t > 31 else ""}adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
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
