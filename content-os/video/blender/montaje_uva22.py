"""Montaje de «No te comas la última uva», parte 2 (piezas de montaje_uva12.py).
  python montaje_uva22.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos]"""
import os, sys, re, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); os.environ['UVA12'] = S = os.environ.get('UVA22', '/tmp/claude-0/s/395794575478/scratchpad/uva22/')
sys.path.insert(0, AQ); import montaje_uva12 as Q; from montaje_uva12 import *
FIN = 38.1; src = open(AQ + '/uva22.py').read(); TOMAS = [(m[0], float(m[1]), float(m[2])) for m in re.findall(r"(s\d\d)=\(([\d.]+), ([\d.]+), s", src[src.index('TOMAS = '):])]
V0 = json.load(open(AQ + '/../voces/ultima_uva2.json')); M.TOMAS = TOMAS
for p in V0:
    if p['q'] == 'h' and 'NOOO' in p['p']: p['fin'] = 22.42
for p in V0:
    if p['p'].startswith('¡Mmm'): p['fin'] = 5.6
    if 'novio' in p['p']: p['fin'] = 3.62
    if p['p'] == 'come!': p['fin'] = 8.68
V0 = sorted(V0 + [dict(p='¡NOOOOOO!', t=22.47, fin=23.6, q='p')], key=lambda p: p['t'])   # el cocinero
M.VOZ = [p for p in V0 if p['q'] != 'z']
Q.palabras = lambda n, t: (4, sum(t >= p['t'] - .04 for p in V0 if p['q'] == 'z')); MSG = {'s08': 4}
DONG = (3.95, 6.05, 7.55, 9.0, 11.0, 13.1, 15.7, 17.35, 19.95, 25.35, 30.5)
CAM = dict(s01=(1.06, 1.16, 0, 0, 0, -30), s02=(1.0, 1.14, 0, 0, -40, 0), s03=(1.3, 1.12, 0, 40, 0, 20), s04=(1.1, 1.13, 0, 100, 0, 118), s05=(1.0, 1.1, 0, 0, 20, 0), s06=(1.0, 1.1, 0, 0, 0, 0), s07=(1.02, 1.14, 0, 0, 0, 30), s08=(1.02, 1.14, 0, 0, 0, 0), s09=(1.02, 1.14, 0, 0, -40, -10), s10=(1.0, 1.14, 0, 0, 0, -10), s11=(1.04, 1.24, 0, 0, 0, -20), s12=(1.0, 1.14, 0, 0, 0, 0), s13=(1.0, 1.12, 0, 0, 0, 0), s14=(1.0, 1.06, 0, 0, 0, 0), s15=(1.0, 1.08, 0, 0, 0, 0), s16=(1.0, 1.13, 0, 0, 20, 0), s17=(1.0, 1.14, 0, 0, 0, 0), s18=(1.05, 1.3, 0, 20, 0, 60), s19=(1.02, 1.2, 0, 0, 0, 40)); M.CAM = CAM
M.SEMB = {'s03': .5, 's06': .3, 's07': .3, 's12': .6, 's13': .6, 's17': .2}
M.COL = dict(n='#ffe14d', h='#8fe3ff', y='#ff9ed2', p='#ffffff'); M.CLAVES = {'última', 'uva', 'novio', 'plato', 'come', 'tuya', 'quiero', 'sí', 'no', 'quién', 'hermosa', 'gritado', 'nada', 'como', 'a', 'b', 'noooooo'}; M.GR = M.grupos()
M.SUB = {n: (W / 2, y, 920) for n, y in dict(s01=1560, s02=1500, s04=1375, s05=1300, s06=1165, s07=1500, s09=1500, s10=1290, s12=1560, s13=1560, s14=1500, s16=1500, s17=1500, s19=1215).items()}
def anillo(im, x, y, t, k, r=30):
    """Algo dorado que brilla dentro de la uva: no se dice qué es."""
    o = np.zeros((H // 2, W // 2), np.float32); cv2.ellipse(o, (int(x * 4), int(y * 4)), (int(r * 4), int(r * 2.5)), -24, 0, 360, 1, max(2, int(r * .11)), cv2.LINE_AA, 3); g = cv2.GaussianBlur(o, (0, 0), 1.4) * .7 + cv2.GaussianBlur(o, (0, 0), 7) * 1.3; a = np.clip(cv2.resize(g, (W, H)) * k * (.75 + .25 * math.sin(t * 5)), 0, 1)[..., None]; return im * (1 - a * .75) + np.float32([.16, .62, 1]) * a
def ondas(im, x, y, v, t0):
    o = im.copy()
    for k in range(3):
        u = (v - t0 - k * .1) / .55
        if 0 < u < 1: cv2.circle(o, (int(x), int(y)), int(40 + 380 * sale(u)), (.35, .85, 1), max(3, int(22 * (1 - u))), cv2.LINE_AA)
    return im * .4 + o * .6
def escena(t):
    n, a, b = M.toma(t); I = M.info(n); z, dx, dy = M.camara(n, a, b, t); v = t - a; l = M.fija(n, 'lejos'); iq = int((t - I['t0']) * I['fps'] + 1e-6); q = I['cuadros'][min(len(I['cuadros']) - 1, max(0, iq))]; c = M.fija(n, 'cerca'); el = W / l.shape[1]; zl = 1 + (z - 1) * .55 + .012
    k = 0; amp = 30
    if n == 's03' and v < .6: k = math.exp(-v * 6)
    if n in ('s12', 's13') and v < .5: k = math.exp(-v * 7)
    if n == 's04' and 1.05 < v < 1.5: k = math.exp(-(v - 1.05) * 9) * .8
    if n == 's09' and .1 < v < .5: k = math.exp(-(v - .1) * 9) * .7
    if n == 's16' and .24 < v < .6: k = math.exp(-(v - .24) * 9) * .5
    if n == 's15' and .5 < v < .8: k = math.exp(-(v - .5) * 9) * .6
    if k: dx += amp * .7 * k * math.sin(v * 60); dy += amp * k * math.cos(v * 47); z *= 1 + .06 * k
    if n in MSG and v < .42: dx += 13 * (1 - v / .42) * math.sin(v * 190)
    if n in ('s06', 's07'):   # golpe de cámara con cada «¡que sí!» «¡que no!»
        for t0 in (10.2, 11.05, 11.62, 12.06, 12.62):
            if 0 <= t - t0 < .3: e_ = math.exp(-(t - t0) * 11); z *= 1 + .075 * e_; dx += 16 * e_ * math.sin((t - t0) * 50)
    if n == 's19' and t > 35.75: z *= 1 + .05 * ease((t - 35.75) / .2)
    if n == 's19' and t > 37.4: e_ = ease((t - 37.4) / .7); z *= 1 + .1 * e_ * e_
    if n in ('s01', 's02', 's03', 's07', 's09', 's18', 's19'): zl = z
    X = lambda p: ((p[0] / I['W'] * W - W / 2) * z + W / 2 + dx, (p[1] / I['H'] * H - H / 2) * z + H / 2 + dy); pf = 1 if zl == z else .45
    im = mover(l, 0, 0, el, zl, dx * pf, dy * pf, 0, cv2.BORDER_REPLICATE)[..., :3]
    for x, y, x2 in q.get('pies', []):
        x, y = X((x, y)); r = (X((x2, 0))[0] - x) * 1.25
        if r > 5 and -r < x < W + r and 0 < y < H + r: o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x / 4), int(y / 4)), (int(r / 4), max(1, int(r / 11))), 0, 0, 360, 1, -1, cv2.LINE_AA); im = im * (1 - .55 * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(1, r / 26)), (W, H))[..., None])
    if c is not None: im = sobre(im, mover(c, 0, 0, W / c.shape[1], z, dx, dy, 1))
    for x, y, x2, y2, alt in q.get('som', []):   # sombra del plato que se mueve, sobre la mesa
        x, y = X((x, y)); a_, b_ = X((x2, y2)); rx, ry = max(2, (a_ - x) * 1.08), max(2, (b_ - y) * 1.15)
        if x - rx > W: continue
        o = np.zeros((H // 4, W // 4), np.float32); cv2.ellipse(o, (int(x * 2), int(y * 2)), (int(rx * 2), int(ry * 2)), 0, 0, 360, 1, -1, cv2.LINE_AA, 3); im = im * (1 - .5 * max(0, 1 - alt * .9) * cv2.resize(cv2.GaussianBlur(o, (0, 0), max(2, rx / 34 + alt * 12)), (W, H))[..., None])
    hielo = 1 if n in ('s01', 's02') else 0
    if hielo: im = confeti(grieta(im, .82), 33.45, (32.95,), 70)   # el bar sigue parado; solo se mueve ella
    if q['f']: im = sobre(im, mover(M.muneco(n, q['f']), q['x'] * W, q['y'] * H, W / q['w'], z, dx, dy, 1))
    if n in MSG: im = Q.tapa_movil(im, I, X, n, t, v)
    im = M.color(im if hielo else M.polvo(im, t, n), n, t)
    if n == 's03' and v < .3: im = grieta(im, .82 * (1 - ease(v / .3)))   # y todo vuelve a tener color
    if n in ('s16', 's18', 's19', 's11') and q.get('ptos'): e_ = {'s16': 27, 's18': 13, 's19': 24, 's11': 33}[n] * z; x, y = X(q['ptos'][0]); im = anillo(im, x + e_ * .72, y + e_ * 1.15, t, {'s16': .75 * ease((v - .5) / .4), 's18': .4, 's19': .85, 's11': .35}[n], e_)
    return im, n, a, b, v, q, X
def rotulos(im, n, a, b, v, q, X, t):
    if t < 3.95:
        s_ = (1 - ease((t - 3.75) / .15)) * (1 + .05 * math.exp(-t * 5) * math.sin(t * 26)); im = pega(im, pildora('HABÉIS VOTADO', 92, (17, 17, 17, 255), BL, 28, 40, 20), W / 2, 215, s_); return pega(im, pildora('¡LE CAMBIA EL PLATO!', 78, (24, 110, 214, 255), BL, 28, 40, 20), W / 2, 362, s_, 1, -.02)
    k = sum(t >= d for d in DONG); d = DONG[k - 1]; im = hora(im, f'CAMPANADA {k} DE 12', (t - d + .06) / .2, tam=74); im = im if n in ('s04', 's17') else pega(im, pildora('TÚ DECIDES EL FINAL' if n != 's19' else 'PARTE 3: EL FINAL', 48, RO, BL, 18, 26, 14), W / 2, 338, bote((t - 4.25) / .25) if n != 's19' else bote(v / .2 + .3), 1, -.02)
    if q.get('ptos'):
        x, y = X(q['ptos'][0])
        for m, t0 in (('s04', .8), ('s04', 1.05), ('s06', .5), ('s07', 1.75), ('s10', .42), ('s10', 1.5), ('s11', .15), ('s16', .6), ('s18', .9), ('s19', .9), ('s19', 2.6), ('s19', 4.6), ('s19', 5.5)):
            if m == n: im = destello(im, x, y, (v - t0) / .75, 210 if n != 's18' else 130)
        if n == 's15' and v > .5: im = ondas(im, W / 2, 1050, v, .5)
    if n == 's19': im = panel(im, 'A', 'SE LA COME', 1355, 32.8, t, RO); im = panel(im, 'B', 'NO SE LA COME', 1515, 34.05, t, (24, 110, 214, 255))
    return im
FIESTA = {'s03', 's05', 's06', 's15'}
def cuadro(t):
    im, n, a, b, v, q, X = escena(t)
    if n in FIESTA: im = confeti(im, t, (3.97,) if n == 's03' else (24.8,) if n == 's15' else (), {'s03': 70}.get(n, 16))
    im = M.subtitulos(rotulos(im, n, a, b, v, q, X, t), t)
    if v < .08 and n in ('s03', 's12', 's13'): im = im + (1 - im) * (.75 if n == 's03' else .3) * (1 - v / .08)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
EF = [('hit', 0, .2), ('tick', .3, .2), ('tick', .8, .2), ('whoosh', 1.0, .3), ('clink', 1.18, .16), ('tap', 1.93, .7), ('clink', 1.95, .3), ('ding', 2.3, .16), ('pop', 2.5, .15), ('riser', 3.3, .16), ('petardo', 3.97, .25), ('murmullo3', 3.98, .5), ('matasuegras', 4.1, .28), ('murmullo2', 5.0, .16), ('trago', 5.6, .3), ('ding', 5.8, .3), ('rayado', 5.98, .16), ('hit', 6.05, .22), ('zas', 7.55, .2), ('murmullo2', 7.6, .22), ('matasuegras', 8.3, .16),
 ('zas', 9.12, .2), ('rueda', 9.15, .3), ('tap', 9.42, .4), ('rueda', 10.2, .3), ('tap', 10.5, .4), ('rueda', 10.86, .3), ('zas', 11.0, .2), ('zas', 11.42, .16), ('tap', 11.62, .4), ('zas', 11.94, .16), ('tap', 12.14, .4), ('zas', 12.42, .16), ('tap', 12.6, .4), ('whoosh', 12.72, .5), ('rueda', 12.74, .35), ('buzz', 13.1, .28), ('latido', 13.14, .2), ('latido', 14.3, .3), ('boing', 15.8, .16), ('hit', 15.8, .22), ('whoosh', 16.18, .1), ('silbido', 16.75, .1), ('rueda', 17.35, .4), ('tap', 17.71, .5), ('ding', 17.8, .3), ('pop', 18.78, .3),
 ('ding', 20.1, .16), ('latido', 20.1, .6), ('latido', 20.7, .65), ('hit', 21.25, .35), ('hit', 22.45, .35), ('ptu', 23.74, .5), ('pop', 23.75, .4), ('whoosh', 23.8, .35), ('silbido', 24.3, .16), ('ding', 24.8, .75), ('tap', 24.8, .7), ('whoosh', 24.88, .3), ('boing', 25.59, .16), ('trago', 30.12, .5), ('zas', 28.7, .15), ('hit', 30.5, .15), ('latido', 31.0, .45), ('latido', 31.8, .45), ('latido', 32.45, .3), ('pop', 32.8, .3), ('pop', 34.05, .3), ('hit', 35.75, .2), ('latido', 37.3, .45), ('latido', 37.7, .5), ('tick', 37.5, .3), ('tick', 37.9, .35)] + [('campanada', d, .6 if i in (0, 8, 10) else .15 if i in (1, 5) else .3) for i, d in enumerate(DONG)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', D + 'voces/ultima_uva2.mp3', '-i', D + 'musica/ultima_uva2.mp3']; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', '[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.6[m0]']; et = ''
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},{"atrim=0:2.2,afade=t=out:st=1.2:d=1," if n == "campanada" else "atrim=0:0.24,afade=t=out:st=0.16:d=0.08," if n == "buzz" else ""}adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    # música y efectos se apartan cuando alguien habla
    f.append(f'[m0]{et}amix=inputs={len(ef)+1}:normalize=0:duration=first,apad=whole_dur={FIN}[f0]'); f.append('[f0][sc]sidechaincompress=threshold=0.04:ratio=3.4:attack=12:release=240[f1]')
    f.append(f'[voz][f1]amix=inputs=2:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(FIN * FPS)); c = [(x, min(x + 80, N)) for x in range(0, N, 80)]; fs = [S + f'tr{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'l.txt', '-c', 'copy', S + 'mudo.mp4'], check=True); sonido(S + 'mudo.mp4', sys.argv[2])
