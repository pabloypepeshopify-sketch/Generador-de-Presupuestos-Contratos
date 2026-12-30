"""Efectos propios de «el abuelo»: frenazo, derrape, motor que pasa, papel que corre y llanto de dibujos. Van a video/.sfx/"""
import numpy as np, wave, os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../'); sys.path.insert(0, D + 'musica/src'); from sinte import *
def g(n, x, v=.9):
    x = x / np.abs(x).max() * v; w = wave.open(D + f'.sfx/{n}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
def goma(d, f0, f1, c):   # goma chirriando: varios tonos ásperos que tiemblan
    n = int(d * SR); t = np.arange(n) / SR; r = np.random.default_rng(3); j = lp(r.standard_normal(n), 28) * 9; y = 0
    for k, a in ((1, 1), (1.51, .6), (2.03, .5), (2.9, .25)): f = (f0 + (f1 - f0) * t / d) * k * (1 + .035 * j); y = y + a * np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR))
    y = y * (.7 + .5 * lp(r.standard_normal(n), 60) * 6) + .8 * hp(lp(r.standard_normal(n), 3500), 700); return hp(lp(y, 5200), 500) * np.interp(t, c[0], c[1])
g('frenazo', goma(.75, 1050, 760, ([0, .01, .4, .75], [.9, 1, .7, 0]))); g('derrape', goma(1.05, 820, 1080, ([0, .08, .7, 1.05], [0, 1, .8, 0])))
n = int(1.25 * SR); t = np.arange(n) / SR; f = np.interp(t, [0, .85, 1.0, 1.25], [118, 140, 128, 96]); ph = np.cumsum(f) / SR; m = lp(sum(((ph * k) % 1 - .5) / k for k in (1, 2, 3)) + .25 * np.random.default_rng(1).standard_normal(n), 1300) * np.interp(t, [0, .6, 1.0, 1.25], [.15, .5, 1, .25]); g('motor', m)
n = int(.95 * SR); t = np.arange(n) / SR; r = np.random.default_rng(5); g('papel', hp(r.standard_normal(n), 2200) * (.35 + .65 * (np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, .8, .95], [14, 34, 20])) / SR) > 0)) * np.interp(t, [0, .05, .8, .95], [0, .8, 1, 0]))
