"""Sonido de «Resaca en 5 países»: una música por país cortada en cada cambio, el silencio de Japón con su «clac», la fiesta de España que se oye apagada hasta que se ve, y la mezcla."""
import os, sys, math, subprocess, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); os.environ.setdefault('FIN', '/tmp/claude-0/s/395794575478/scratchpad/res/')
import sonido_paises_fin as P; from sonido_paises_fin import lee, grave, curva, D, S, SR
FIN = 22.96
def wav(n, y): y = np.asarray(y, float); y = y if y.ndim == 2 else np.stack([y, y], 1); y = (y / np.abs(y).max() * .9).astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', D + f'.sfx/{n}.wav'], input=y.tobytes(), check=True)
def efectos():   # los que no había: bandeja, trueno, almeja, chapuzón, pitido de oídos
    ru = np.random.default_rng(3); T = lambda d: np.arange(int(d * SR)) / SR
    def metal(f0, d, k): t = T(d); return sum(a * np.exp(-t * k * (1 + .35 * i)) * np.sin(math.tau * f0 * r * t + i) for i, (r, a) in enumerate(((1, 1), (1.47, .8), (2.09, .9), (2.56, .6), (3.42, .7), (4.19, .5), (5.43, .45), (6.79, .35), (8.21, .3))))
    t = T(1.5); y = np.zeros(len(t))
    for q, g, f in ((0, 1, 430), (.21, .5, 470), (.36, .34, 455), (.47, .24, 480), (.55, .17, 465), (.61, .12, 475), (.66, .09, 470)): m = metal(f, 1.5 - q, 7) * g; i = int(q * SR); y[i:i + len(m)] += m[:len(y) - i]; n = ru.normal(0, 1, 900) * np.exp(-np.arange(900) / 130) * g * 2.2; y[i:i + 900] += n
    for q, f in ((.12, 2900), (.3, 3300), (.44, 2700)): m = metal(f, .4, 16) * .3; i = int(q * SR); y[i:i + len(m)] += m   # cubiertos
    wav('clang', y * np.minimum(1, (1.5 - t) / .2))
    t = T(1.7); n = np.fft.irfft(np.fft.rfft(ru.normal(0, 1, len(t))) * (1 / (1 + (np.fft.rfftfreq(len(t), 1 / SR) / 170) ** 3)), len(t)); n /= np.abs(n).max(); b = np.sin(math.tau * (38 * t + 26 * (1 - np.exp(-t * 9)) / 9 * 2.2)) * np.exp(-t * 2.6); cr = ru.normal(0, 1, len(t)) * np.exp(-t * 16) * .35; wav('trueno', np.tanh((b * 1.1 + n * 1.1 * np.exp(-t * 2.2) * (1 + .5 * np.sin(t * 23)) + cr) * 1.5) * np.minimum(1, t / .003))
    t = T(.09); wav('clac', (np.sin(math.tau * 1900 * t) * .8 + np.sin(math.tau * 3100 * t) * .4 + ru.normal(0, .5, len(t)) * np.exp(-t * 300)) * np.exp(-t * 90))
    t = T(.5); y = np.zeros(len(t))
    for q, f in ((0, 260), (.07, 420), (.13, 340), (.2, 520), (.28, 610)): k = T(.12); m = np.sin(math.tau * (f * k + f * 3.2 * k * k)) * np.exp(-k * 26); i = int(q * SR); y[i:i + len(m)] += m * (1 if q == 0 else .5)
    n = np.fft.irfft(np.fft.rfft(ru.normal(0, 1, len(t))) * (1 / (1 + (np.fft.rfftfreq(len(t), 1 / SR) / 1500) ** 2)), len(t)); wav('chapuzon', y + n / np.abs(n).max() * np.exp(-t * 17) * .9)
    t = T(.9); wav('oidos', np.sin(math.tau * 3900 * t) * np.exp(-t * 4) * np.minimum(1, t / .02) * np.minimum(1, (.9 - t) / .1))
    t = T(.95); f = 74 + 16 * np.sin(math.tau * .55 * t); fa = np.cumsum(f) / SR; wav('ronquido', (np.sign(np.sin(math.tau * fa)) * .25 + 2 * (fa % 1) - 1) * (.55 + .45 * np.sin(math.tau * 24 * t)) * np.sin(math.pi * t / .95) ** .8)
PAIS = [('ini', 0, 0, 2.33, 1.0), ('mex', 0, 2.31, 5.92, 1.0), ('japon', 1.0, 5.98, 9.1, .5), ('cumbia', .44, 9.84, 13.06, 1.0), ('ing', 0, 13.08, 16.5, 1.0), ('esp', 0, 17.04, 22.9, 1.0)]   # (música, desde qué segundo suya, entra, sale, volumen)
def frena(x, i0, w): u = np.arange(w) / w; pos = i0 + np.cumsum((1 - u) ** 1.2); i = np.minimum(pos.astype(int), len(x) - 2); f = (pos - i)[:, None]; return (x[i] * (1 - f) + x[i + 1] * f) * (1 - u[:, None]) ** .5
def nivela(x, obj=.13, f=.65):   # acerca cada trozo de música al mismo volumen, para que no haya huecos ni sustos
    e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(8820) / 8820, 'same') + 1e-7); return x * np.clip((obj / e) ** f, .3, 5)[:, None].astype(np.float32)
def musica():
    n = int(FIN * SR); y = np.zeros((n, 2), np.float32)
    for m, s0, a, b, g in PAIS:
        x = lee(S + f'voz/{m}.mp3')[int(s0 * SR):]; x = nivela(x); k = min(int((b - a) * SR), len(x), n - int(a * SR)); z = x[:k] * g; r = int(.03 * SR)
        if m == 'ing': i0 = int((16.18 - a) * SR); z[i0:k] = frena(x, i0, k - i0) * g   # se duerme encima del plato y la banda se para
        if m == 'esp':   # se oye con la cabeza embotada hasta que se ve la fiesta; con el grito, apagada otra vez
            so = grave(z, 560) * 3.2; t_ = a + np.arange(k) / SR; q = np.interp(t_, [20.62, 20.74, 21.78, 21.84], [0, 1, 1, 0])[:, None].astype(np.float32); z = so * (1 - q) + z * 1.7 * q
        z[-r:] *= np.linspace(1, 0, r)[:, None]; i = int(a * SR); y[i:i + k] += z
    y *= 2 * curva(n, [(0, .6), (.18, .6), (.2, .3), (.5, .8), (1.0, 1.3), (2.3, 1.3), (2.31, 1), (5.9, 1), (7.9, .9), (8.25, .0), (9.8, 0), (9.84, 1), (16.9, 1), (17.04, .8), (20.7, .8), (20.74, 1.05), (21.78, 1.05), (21.84, .35), (22.7, .35), (FIN, 0)]); y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((np.abs(y) - .7) / .28)), y); q = D + 'musica/resaca_paises.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '256k', q], input=y.astype(np.float32).tobytes(), check=True); return q
CAIDAS = [13.88, 14.03, 14.2, 14.43, 14.63, 14.8, 14.98, 15.1, 15.28]
# (efecto, segundo, volumen[, duración máxima])
EF = [('clang', .2, .8, 1.3), ('hit', .2, .5), ('boing', .34, .14), ('pop', .42, .2), ('tap', 1.5, .3), ('tap', 1.63, .3), ('tap', 1.76, .3), ('tap', 1.89, .3), ('tap', 2.02, .35), ('whoosh', 2.0, .3),
 ('whoosh', 2.25, .32), ('sello', 2.36, .4), ('pop', 2.5, .2), ('critico', 3.27, .6, .4), ('mordisco', 3.29, .8), ('riser', 3.86, .16, .8), ('fuego', 4.1, .25, .6), ('hit', 4.63, .8), ('fuego', 4.63, .42, 1.0), ('silbido', 4.64, .18, .5), ('whoosh', 4.64, .4), ('xp', 5.0, .22), ('ding', 5.08, .3), ('sello', 5.1, .35),
 ('whoosh', 5.9, .28), ('tap', 6.02, .35), ('grillo', 8.5, .05, .6), ('clac', 9.18, .7), ('trueno', 9.2, .46, .8), ('cristales', 9.22, .12), ('boing', 9.24, .14), ('tap', 9.52, .4), ('oidos', 9.3, .1, .5),
 ('whoosh', 9.76, .3), ('sello', 9.88, .4), ('tap', 10.77, .55), ('whoosh', 10.7, .25), ('whoosh', 11.36, .34), ('chorro', 11.56, .4, 1.15), ('trago', 11.9, .35), ('trago', 12.3, .35), ('pop', 12.76, .5), ('xp', 12.78, .24), ('sello', 12.88, .35), ('eructo', 12.8, .0),
 ('whoosh', 13.0, .32), ('sello', 13.13, .4)] + [('tap', c, .55) for c in CAIDAS] + [('pop', c + .01, .12) for c in CAIDAS] + [('chorro_corto', 15.52, .3), ('papel', 15.55, .25), ('whoosh', 16.02, .35), ('hit', 16.18, 1.0), ('ptu', 16.19, .6), ('boing', 16.26, .1), ('ronquido', 16.3, .22), ('sello', 16.42, .3),
 ('whoosh', 16.9, .2), ('sello', 17.2, .16), ('murmullo3', 17.2, .08, 1.1), ('whoosh', 18.26, .25), ('tap', 18.67, .8), ('ding', 18.69, .5), ('xp', 18.7, .2), ('whoosh', 19.2, .3), ('hit', 19.4, .7), ('copa1', 19.4, .3), ('copa2', 19.52, .35), ('boing', 19.45, .1),
 ('chapuzon', 20.48, .9), ('chapuzon', 20.66, .7), ('matasuegras', 20.76, .2), ('murmullo2', 20.74, .4, 1.04), ('ding', 20.8, .14), ('critico', 21.06, .5), ('oidos', 21.86, .16), ('rayado', 21.76, .22, .2), ('whoosh', 22.56, .4), ('copa3', 22.6, .2), ('riser', 22.5, .14, .44)]
def sonido(ent, sal, FIN=FIN, fondo=False):
    efectos(); mu = musica(); P.gong = lambda *a: None; P.musica = lambda: mu; P.EF = [e for e in EF if e[2] > 0]; P.sonido(ent, sal, FIN, fondo)
if __name__ == '__main__': sonido(sys.argv[1], sys.argv[2], FIN, len(sys.argv) > 3)
