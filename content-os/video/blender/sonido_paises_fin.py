"""Sonido de «Fin de año en cada país»: una música por país, cortada a compás en cada cambio, y la mezcla con voz y efectos."""
import os, sys, math, subprocess, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); D = AQ + '/../'; S = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/fin/'); SR = 44100
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def grave(x, fc):   # paso bajo por FFT con caída suave
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (1 / (1 + (f / fc) ** 4))[:, None], len(x), axis=0).astype(np.float32)
def curva(n, P): return np.interp(np.arange(n) / SR, [a for a, _ in P], [b for _, b in P]).astype(np.float32)[:, None]
PAIS = [('polka', .44, 0, 5.1, 1.0), ('cumbia', .44, 5.1, 8.62, 1.0), ('andes', .44, 8.62, 11.62, .95), ('japon', 0, 12.42, 15.5, 3.6), ('rumba', .08, 15.47, 21.2, 4.0)]   # (música, desde qué segundo suya, entra, sale, volumen)
def musica():
    n = int(21.2 * SR); y = np.zeros((n, 2), np.float32)
    for m, s0, a, b, g in PAIS:
        x = lee(S + f'voz/{m}.mp3')[int(s0 * SR):]; k = min(int((b - a) * SR), len(x)); z = x[:k] * g; r = int(.03 * SR); z[-r:] *= np.linspace(1, 0, r)[:, None]
        if m == 'andes':   # la cinta se para en seco cuando ve arder su maleta
            i0, i1 = int((11.3 - a) * SR), k; w = i1 - i0; u = np.arange(w) / w; pos = i0 + np.cumsum((1 - u) ** 1.2); i = pos.astype(int); f = (pos - i)[:, None]; z[i0:i1] = (x[i] * (1 - f) + x[i + 1] * f) * g * (1 - u[:, None]) ** .5
        y[int(a * SR):int(a * SR) + k] += z
    y *= curva(n, [(0, .55), (.5, .6), (2.0, .75), (2.2, 1), (14.6, 1), (14.75, .4), (15.4, .4), (15.5, 1), (17.9, 1), (18.1, 1.25), (19.7, 1.25), (19.85, .7), (20.85, .7), (20.95, 1.1), (21.15, 1.0), (21.2, 0)]); y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((np.abs(y) - .7) / .28)), y); q = D + 'musica/fin_de_ano_paises.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '256k', q], input=y.astype(np.float32).tobytes(), check=True); return q
# (efecto, segundo, volumen[, duración máxima])
CAMP = [18.03 + .16 + .132 * i for i in range(12)]
EF = [('murmullo3', 0, .8, 2.0), ('petardo', .0, .25), ('matasuegras', .15, .12), ('whoosh', 1.93, .3), ('sello', 2.1, .4), ('murmullo2', 2.1, .3, 2.0)] + [('tap', 2.35 + .22 * i, .5) for i in range(5)] + [('boing', 3.25, .14), ('tap', 3.55, .8), ('whoosh', 3.98, .35), ('hit', 4.48, .9), ('zas', 4.48, .4), ('mordisco', 4.63, 1.0), ('hit', 4.64, .8), ('puerta', 4.64, .4), ('pop', 4.84, .3), ('boing', 4.86, .16),
 ('whoosh', 5.0, .32), ('sello', 5.13, .4), ('rueda', 5.1, .5, 1.66), ('murmullo3', 5.1, .3, 3.4), ('pop', 5.62, .3), ('zas', 6.22, .6), ('whoosh', 6.24, .3), ('whoosh', 6.7, .3), ('rueda', 6.76, .5, 1.8), ('aleteo', 6.8, .5, .9), ('aleteo', 7.65, .5, .9),
 ('whoosh', 8.52, .32), ('sello', 8.65, .4), ('whoosh', 9.0, .5), ('fuego', 9.04, .4, 2.2), ('hit', 9.05, .3), ('murmullo1', 9.06, .4, 1.2), ('whoosh', 10.85, .35), ('hit', 11.27, .1), ('fuego', 11.5, .5, .9), ('whoosh', 11.5, .4), ('pip', 11.18, .0),
 ('whoosh', 12.33, .3), ('sello', 12.45, .3), ('campana', 12.94, .8, 1.7), ('hit', 12.94, .3), ('campana', 13.62, .5, 1.0), ('hit', 13.62, .14)] + [('campana', 12.42 + q, .32, .7 - .2 * (q > 1.8)) for q in (1.52, 1.74, 1.9, 2.04, 2.16)] + [('tick', 14.0 + .05 * i, .14) for i in range(12)] + [('grillo', 14.66, .2), ('pop', 15.24, .3), ('ding', 15.26, .12), ('derrape', 15.42, .3, .36), ('sello', 15.5, .35), ('pop', 15.82, .25),
 ('whoosh', 16.15, .22), ('tap', 16.56, .9), ('ding', 16.58, .5), ('xp', 16.6, .22), ('whoosh', 17.1, .3), ('hit', 17.33, .8), ('copa1', 17.33, .5), ('boing', 17.4, .12), ('pop', 17.6, .3)] + [e for i, c in enumerate(CAMP) for e in (('pop', c, .4), ('ding', c - .02, .16 + .01 * i))] + [('mordisco', c, .3) for c in CAMP[::3]] + [('campanada', CAMP[-1], .4), ('trago', 19.95, .14), ('murmullo2', 19.8, .25, 1.1), ('boing', 20.93, .3), ('whoosh', 20.95, .4), ('riser', 20.6, .14, .58)]
def gong(f0=92, dur=3.2):
    """Campana de templo: parciales inarmónicos que laten despacio."""
    t = np.arange(int(dur * SR)) / SR; y = np.zeros((len(t), 2))
    for r, a, d in ((.5, .5, .9), (1, 1, 1.1), (1.003, .7, 1.1), (1.19, .45, 1.8), (1.56, .35, 2.2), (2.0, .5, 1.9), (2.008, .35, 1.9), (2.74, .3, 3), (3.0, .22, 3.4), (3.76, .16, 4.5), (4.9, .12, 6), (6.3, .08, 9)):
        for c in (0, 1): y[:, c] += a * np.exp(-t * d) * np.sin(math.tau * f0 * r * t * (1 + .0006 * c) + r * 2 + c)
    ru = np.random.default_rng(1).normal(0, 1, len(t)); k = np.exp(-t * 45); y += (np.convolve(ru, np.ones(24) / 24, 'same') * k * 2.4)[:, None]; y *= np.minimum(1, t / .002)[:, None]; y = (y / np.abs(y).max() * .9).astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', D + '.sfx/campana.wav'], input=y.tobytes(), check=True)
def sonido(ent, sal, FIN, fondo=False):
    gong(); mu = musica(); ef = [e for e in EF if os.path.exists(D + f'.sfx/{e[0]}.wav')]; [print('falta', e[0]) for e in EF if e not in ef]; ins = ['-i', S + 'voz.wav', '-i', mu]; f = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={FIN},asplit=2[voz0][sc]', f'[voz0]acompressor=threshold=0.07:ratio=2.5:attack=6:release=120:makeup=1.5,volume={0 if fondo else 1}[voz]', '[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.55[m0]']; et = ''
    for i, e in enumerate(ef):
        n, t, g = e[:3]; c = f'atrim=0:{e[3]},afade=t=out:st={max(0, e[3]-.12)}:d=0.12,' if len(e) > 3 else ''; ins += ['-i', D + f'.sfx/{n}.wav']; f.append(f'[{i+3}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g},{c}adelay={int(t*1000)}:all=1[e{i}]'); et += f'[e{i}]'
    f.append(f'[m0]{et}amix=inputs={len(ef)+1}:normalize=0:duration=first,apad=whole_dur={FIN}[f0]'); f.append('[f0][sc]sidechaincompress=threshold=0.035:ratio=4:attack=10:release=220[f1]')
    f.append(f'[voz][f1]amix=inputs=2:normalize=0:duration=first,apad,atrim=0:{FIN}{"" if fondo else ",loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=false:attack=2:release=40"},aresample=44100{"" if fondo else ",alimiter=limit=0.7:level=false:attack=4:release=60"}[a]'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ent, *ins, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(FIN), sal], check=True)
if __name__ == '__main__': sonido(sys.argv[1], sys.argv[2], 21.2, len(sys.argv) > 3)
