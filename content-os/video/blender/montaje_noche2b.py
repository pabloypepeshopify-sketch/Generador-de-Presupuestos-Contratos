"""«7 noches», parte 2, montaje rápido: pide el «YO» desde el segundo 0, sin el cartel de CERRADO. Reaprovecha las tomas de noche2.py recortadas.
  python montaje_noche2b.py foto t[,t…] | video salida.mp4 | sonido mudo.mp4 salida.mp4 [x = solo música y efectos] | tabla"""
import montaje_noche2 as B; from montaje_noche2 import *
# toma, desde, hasta (segundos de la toma original), duración, segundo de la voz (si no es el de la toma), zoom extra
ED = [('s20', 50.0, 52.05, 2.05), ('s22', 52.05, 54.6, 2.55), ('s02', 1.55, 3.75, 2.5, 56.0), ('s03', 3.8, 6.1, 2.3), ('s04', 6.4, 8.65, 2.25), ('s05', 9.03, 10.3, 1.27), ('s06', 10.6, 11.25, .65), ('s07', 11.65, 12.85, 1.2),
 ('s08', 13.05, 13.75, .7), ('s08', 14.12, 15.18, 1.06, None, 1.12), ('s09', 15.25, 18.2, 2.95), ('s10', 18.45, 19.4, .95), ('s10', 19.68, 21.2, 1.52, None, 1.1), ('s11', 21.8, 23.85, 2.05), ('s12', 24.45, 27.15, 2.7), ('s21', 27.52, 29.3, 1.78), ('s14', 29.62, 30.55, .93), ('s15', 31.0, 32.75, 1.75), ('s16', 32.95, 34.5, 1.55), ('s16', 34.68, 36.5, 1.82, None, 1.04), ('s19', 40.68, 45.35, 4.67)]
SEG = []; _t = 0
for e in ED: e = (*e, *(None, 1.0)[len(e) - 4:]); SEG.append(dict(n=e[0], a=e[1], b=e[2], d=e[3], v=e[1] if e[4] is None else e[4], z=e[5], T=round(_t, 3))); _t += e[3]
FIN = round(_t, 2); AB = {n: (a, b) for n, a, b in TOMAS}; ACT = [SEG[0]]; B.contador_base = B.contador; T_DE = lambda n: next(s['T'] for s in SEG if s['n'] == n)
M.TOMAS = TOMAS; M.toma = lambda t: (ACT[0]['n'], *AB[ACT[0]['n']]); _cam = M.camara
CAM.update(s20=(1.03, 1.1, 0, 0, 0, 0), s21=(1.0, 1.1, 0, 0, 0, 0), s22=(1.0, 1.16, 0, 0, 0, -10)); M.SUB.update(s20=(W / 2, 1520, 920), s22=(W / 2, 1560, 920), s21=(W / 2, 1540, 920)); B.JU.add('s22'); M.CLAVES |= {'cien', 'cierran', 'aquí'}
def camara(n, a, b, t):
    z, dx, dy = _cam(n, a, b, t); s = ACT[0]; v = ACT[1] if len(ACT) > 1 else 9
    if v < .25 and t - a > .05: z *= 1 + .07 * (1 - M.sale(v / .25))   # golpe de zoom en cada corte
    return z * s['z'], dx, dy
M.camara = camara
def fijo(im, T):   # rótulo pequeño que no se va
    u = bote((T - T_DE('s02') - .1) / .25); return pega(im, pildora('COMENTA «YO» Y SALES', 46, RO, BL, 20, 28, 12), W / 2, 122, u)
def cuenta(im, v, y=0): im = pega(im, pildora('SILLAS LLENAS', 40, BL, NE, 16, 24, 10), W / 2, 226 + y, bote(v / .26)); return pega(im, pildora('2 / 100', 132, (17, 20, 30, 240), BL, 30, 50, 18), W / 2, 346 + y, bote((v - .1) / .26) * (1 + .05 * math.sin(max(0, v - .5) * 7) * math.exp(-max(0, v - .5) * 1.4)))
def cuadro(T):
    s = next((s for s in reversed(SEG) if T >= s['T'] - 1e-6), SEG[0]); v2 = T - s['T']; t = s['a'] + v2 * (s['b'] - s['a']) / s['d']; tv = s['v'] + v2; ACT[:] = [s, v2]; n = s['n']; im, n, a, b, v, q, X = B.escena(t)
    if n in ('s20', 's22'):
        u = bote((T + .3) / .26); p = 1 + .07 * max(0, 1 - abs(T - .62) / .2); im = pega(im, pildora('COMENTA «YO»', 116, RO, BL, 32, 44, 22), W / 2, 222, u * p, 1, -.02); im = pega(im, pildora('Y SALES AQUÍ', 104, NE, BL, 26, 42, 18), W / 2, 394, u * (1 + .06 * max(0, 1 - abs(T - 1.55) / .2)))
    elif n == 's02': im = cuenta(im, v2 - .25)
    elif n == 's11': im = cuenta(im, v2 - .75)
    elif n == 's14': im = pega(im, pildora('¡PEDIDO NUEVO!', 88, AM, NE, 26, 38, 20), W / 2, 262, bote((v - .12) / .26), 1, -.02)
    else: im = B.rotulos(im, n, a, b, v, q, X, 99)
    if n not in ('s20', 's22', 's19'): im = fijo(im, T)
    im = M.subtitulos(im, tv)
    if n == 's05' and v2 < .07: im = im + (1 - im) * .35 * (1 - v2 / .07)
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
M.cuadro = cuadro
def efectos():
    R = []
    for s in SEG:
        for n, t, g in EF:
            if s['n'] not in ('s20', 's22', 's02', 's11', 's10') and s['a'] - .02 <= t < s['b']: R.append((n, s['T'] + max(0, t - s['a']) * s['d'] / (s['b'] - s['a']), g))
    X = lambda n, d=0: T_DE(n) + d; ten = [s['T'] for s in SEG if s['n'] == 's10']
    return R + [('puerta', 0, .4), ('ding', .06, .22), ('pop', .55, .25), ('whoosh', X('s22', -.08), .16), ('whoosh', X('s02', -.1), .2), ('pop', X('s02', .26), .3), ('whoosh', X('s03', -.08), .12), ('whoosh', X('s08', -.06), .1), ('latido', ten[0], .4), ('latido', ten[1], .45), ('latido', ten[1] + .75, .3), ('pop', X('s11', .76), .2), ('whoosh', X('s16', -.08), .1), ('whoosh', X('s19', -.08), .14)]
def sonido(ent, sal, fondo=False):
    D = AQ + '/../'; ef = [e for e in efectos() if os.path.exists(D + f'.sfx/{e[0]}.wav')]
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', D + 'voces/siete_noches2.mp3', '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); y = np.zeros(int(FIN * 44100) + 1, np.float32)
    for s in SEG:   # la voz, cortada igual que la imagen
        i, k, n = int(s['T'] * 44100), int(s['v'] * 44100), int(s['d'] * 44100); c = x[k:k + n].copy(); r = np.minimum(1, np.minimum(np.arange(len(c)), np.arange(len(c))[::-1]) / 400); y[i:i + len(c)] = (c * r)[:len(y) - i]
    v = S + f'voz_b{os.getpid()}.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', v], input=y.tobytes(), check=True); ins = ['-i', v, '-i', D + 'musica/noches2b.mp3']; f = ['[1:a]aformat=sample_rates=44100:channel_layouts=stereo,asplit=2[voz0][sc]']
    f += [f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', f"[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume='0.5*(1-0.5*between(t,{T_DE('s08')},{T_DE('s11')}))':eval=frame[m0]", '[m0][sc]sidechaincompress=threshold=0.04:ratio=3.2:attack=15:release=300[mus]']; et = '[voz][mus]'
    for i, (n, t, g) in enumerate(ef): ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'{et}amix=inputs={len(ef)+2}:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True); os.remove(v)
if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'foto':
        os.makedirs(S + 'ver', exist_ok=True)
        for t in sys.argv[2].split(','): cv2.imwrite(S + f'ver/{float(t):05.2f}.jpg', cuadro(float(t)), [1, 92])
    elif m == 'tabla': print(FIN, [(s['n'], s['T']) for s in SEG])
    elif m == 'tramo': M.tramo(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif m == 'sonido': sonido(sys.argv[2], sys.argv[3], len(sys.argv) > 4)
    else:
        N = int(round(FIN * FPS)); c = [(x, min(x + 60, N)) for x in range(0, N, 60)]; fs = [S + f'b{i:02d}.mp4' for i in range(len(c))]; subprocess.run(['xargs', '-P', '4', '-L1', sys.executable, os.path.abspath(__file__), 'tramo'], input='\n'.join(f'{x} {y} {f}' for (x, y), f in zip(c, fs)), text=True, check=True); open(S + 'lb.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', S + 'lb.txt', '-c', 'copy', S + 'mudob.mp4'], check=True); sonido(S + 'mudob.mp4', sys.argv[2])
