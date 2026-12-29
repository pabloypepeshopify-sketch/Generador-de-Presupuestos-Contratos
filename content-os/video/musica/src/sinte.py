"""Sintetizador mínimo (solo numpy) para componer música de fondo a medida de cada vídeo, sincronizada con sus momentos.
Uso: python sinte.py <tema> <salida.mp3>   (temas: thriller, intenso)"""
import numpy as np, subprocess, sys, wave
SR = 44100
rng = np.random.default_rng(7)

def lp(x, fc):  # paso bajo de un polo (fc puede ser array)
    fc = np.broadcast_to(np.asarray(fc, float), x.shape); a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); z = 0.0
    for i in range(len(x)): z = (1 - a[i]) * x[i] + a[i] * z; y[i] = z
    return y
def hp(x, fc): return x - lp(x, fc)
def env(n, at=0.005, dec=0.3, sus=0.0, rel=0.05):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(at, 1e-4)) * (sus + (1 - sus) * np.exp(-t / dec)); r = int(rel * SR)
    if r and n > r: e[-r:] *= np.linspace(1, 0, r)
    return e
def saw(f, n, fase=0): t = np.arange(n) / SR; return 2 * ((t * f + fase) % 1) - 1
def sq(f, n): t = np.arange(n) / SR; return np.sign(np.sin(2 * np.pi * f * t))
def sine(f, n): t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t)
def nota(m): return 440 * 2 ** ((m - 69) / 12)
class Pista:
    def __init__(s, dur): s.x = np.zeros(int(dur * SR) + SR)
    def pon(s, t, y, g=1.0):
        i = int(t * SR); 
        if i >= len(s.x) or i < 0: return
        y = y[:len(s.x) - i]; s.x[i:i + len(y)] += g * y
def kick(g=1.0): n = int(0.45 * SR); t = np.arange(n) / SR; f = 45 + 110 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR; return g * np.sin(ph) * np.exp(-t * 7)
def clap(): n = int(0.25 * SR); x = rng.standard_normal(n); x = hp(lp(x, 4000), 900); return 0.5 * x * env(n, 0.002, 0.08)
def hat(abierto=False): n = int((0.25 if abierto else 0.06) * SR); x = hp(rng.standard_normal(n), 7000); return 0.22 * x * env(n, 0.001, 0.09 if abierto else 0.02)
def tom(f=110): n = int(0.4 * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t * 20))) / SR; return 0.6 * np.sin(ph) * np.exp(-t * 9)
def bajo(m, d, corte=600): n = int(d * SR); x = saw(nota(m), n) + 0.6 * saw(nota(m) * 1.005, n); return 0.35 * lp(x * env(n, 0.004, d * 0.8, 0.4, 0.03), corte)
def pluck(m, d=0.25, corte=3000): n = int(d * SR); x = 0.6 * sq(nota(m), n) + 0.4 * saw(nota(m) * 2, n); return 0.18 * lp(x * env(n, 0.002, 0.08, 0, 0.02), corte)
def pad(ms, d, corte=1200, at=0.4):
    n = int(d * SR); x = sum(saw(nota(m) * k, n, fase=rng.random()) for m in ms for k in (0.997, 1.003)); return 0.06 * lp(x * env(n, at, 99, 1, min(0.4, d / 3)), corte)
def riser(d, g=0.3): n = int(d * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); return g * hp(x, 300 + 6000 * (t / d) ** 2) * (t / d) ** 2
def cuerdas(m, d, g=0.07, corte=2500): n = int(d * SR); t = np.arange(n) / SR; vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t); ph = np.cumsum(nota(m) * vib) / SR; x = 2 * (ph % 1) - 1 + 2 * ((ph * 1.004) % 1) - 1; return g * lp(x * env(n, 0.05, 99, 1, 0.05), corte)

def thriller():  # «MARTES, 23:58»: suspense → acción → frenazo → triunfo → cómico
    D = 16.8; P = Pista(D); aterriza, sera, tu, diez, postre = 10.55, 7.3, 2.95, 13.0, 14.45
    dr = sine(55, int(aterriza * SR)) * 0.25 + sine(82.4, int(aterriza * SR)) * 0.08; dr *= np.minimum(1, np.arange(len(dr)) / SR / 1.5); P.pon(0, dr)
    for b in np.arange(0.0, sera, 1.0): P.pon(b, kick(0.7)); P.pon(b + 0.22, kick(0.45))          # latido
    for i, b in enumerate(np.arange(tu, sera, 0.25)): P.pon(b, bajo([45, 45, 48, 45, 50, 45, 48, 44][i % 8], 0.22, 500))  # ostinato
    P.pon(tu, cuerdas(57, sera - tu, 0.05)); P.pon(tu, cuerdas(60, sera - tu, 0.04)); P.pon(tu + 2, cuerdas(64, sera - tu - 2, 0.035))
    for i, b in enumerate(np.arange(sera, aterriza - 0.05, 0.125)):                              # acción
        P.pon(b, bajo([45, 45, 57, 45, 48, 45, 60, 47][i % 8], 0.11, 900)); 
        if i % 4 == 0: P.pon(b, kick(0.9))
        if i % 4 == 2: P.pon(b, clap(), 0.8)
        P.pon(b, hat(), 0.8)
        if i % 8 == 6: P.pon(b, tom(130)); P.pon(b + 0.06, tom(100))
    for k, m in enumerate([69, 72, 76, 74]): P.pon(sera + k * 0.8, cuerdas(m, 0.75, 0.06, 4000))
    P.pon(aterriza - 2.2, riser(2.2, 0.35))
    P.pon(aterriza + 0.3, sine(41, int(2.0 * SR)) * 0.2 * env(int(2.0 * SR), 0.3, 99, 1, 0.8))   # silencio tenso tras el aterrizaje
    for m in (60, 64, 67, 72): P.pon(diez - 0.05, pad([m], 1.4, 3000, 0.08), 1.6)                 # «Un diez»: acorde mayor
    for i, (b, m) in enumerate(zip(np.arange(postre - 0.1, D, 0.2), [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84])):  # pizzicato cómico
        P.pon(b, pluck(m, 0.18, 4500), 1.2); 
        if i % 2 == 0: P.pon(b, pluck(m - 24, 0.18, 1200), 1.4)
    return P.x

def intenso(cues):  # «¿Cuántos km…?»: subida, beat 128, doble tiempo, rebobinado (cinta), groove mayor, drop final
    D = cues['fin'] + 0.5; P = Pista(D); bpm = 128; b = 60 / bpm; A = cues['abrimos']
    def compas(t0, t1, prog, intens=1.0, lento=False):
        for i, t in enumerate(np.arange(t0, t1, b / 2)):
            k = i // 2; acorde = prog[(k // 4) % len(prog)]
            if i % 2 == 0 and (not lento or k % 2 == 0): P.pon(t, kick(0.95))
            if i % 2 == 1: P.pon(t, hat(True), 0.7 * intens)
            P.pon(t, hat(), 0.5 * intens); P.pon(t + b / 4, hat(), 0.35 * intens)
            if i % 4 == 2: P.pon(t, clap(), 0.9)
            if i % 2 == 1: P.pon(t, bajo(acorde[0] - 12, b / 2 * 0.9, 700))
            P.pon(t, pluck(acorde[(i % 3) + 1] + 12, 0.2, 3500), 0.9 * intens); P.pon(t + b / 4, pluck(acorde[((i + 1) % 3) + 1] + 12, 0.15, 3000), 0.6 * intens)
    menor = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]]; mayor = [[48, 60, 64, 67], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60]]
    for t in np.arange(0, A, b / 2): P.pon(t, hat(), 0.4)                                            # intro filtrada
    P.pon(0, pad([57, 60, 64], A, 700, 0.6)); P.pon(A - 1.6, riser(1.6, 0.4))
    for k, t in enumerate(np.arange(A - b * 2, A, b / 4)): P.pon(t, clap(), 0.3 + k * 0.08)
    compas(A, cues['diez'], menor)
    for i, t in enumerate(np.arange(cues['diez'], cues['quince'], b / 4)):                           # doble tiempo
        P.pon(t, hat(), 0.6); 
        if i % 2 == 0: P.pon(t, kick(1.0)); P.pon(t, bajo(45 + (i // 4) % 4 * 2, b / 4, 1200))
        if i % 4 == 2: P.pon(t, clap(), 0.9)
        P.pon(t, pluck(69 + (i % 8), 0.12, 5000), 0.9)
    P.pon(cues['quince'] - 1.0, riser(1.0, 0.4)); P.pon(cues['quince'], kick(1.2)); P.pon(cues['quince'], pad([45, 52, 57, 60], cues['rebobina'] - cues['quince'], 2500, 0.01), 1.4)
    # rebobinado: lo anterior al revés, frenando como una cinta
    r0, r1 = cues['rebobina'], cues['finReb']; src = P.x[int(A * SR):int(cues['quince'] * SR)][::-1]; n = int((r1 - r0) * SR)
    vel = np.linspace(3.0, 0.15, n); idx = np.cumsum(vel).astype(int); idx = idx[idx < len(src)]; P.pon(r0, 0.6 * src[idx] * np.linspace(1, 0, len(idx)))
    compas(r1, cues['hasta'], mayor, 0.8, lento=True); P.pon(cues['hasta'] - 1.2, riser(1.2, 0.4))
    compas(cues['hasta'], D, mayor, 1.1); P.pon(cues['hasta'], pad([60, 64, 67, 72], D - cues['hasta'], 3500, 0.02), 1.3)
    return P.x

def tictac(cues):  # «¿Cuánto tiempo esperas al camarero?»: tic-tac que se acelera con los años, golpe, y silencio cuando se para el reloj
    D = cues['fin'] + 0.5; P = Pista(D); tres, cin2, y, para = cues['tres'], cues['cin2'], cues['y'], cues['para']
    def tic(alto): n = int(0.05 * SR); return (0.45 if alto else 0.3) * sine(2400 if alto else 1800, n) * env(n, 0.001, 0.012)
    k = 0
    for t in np.arange(0, tres, 0.25): P.pon(t, tic(k % 2 == 0)); k += 1                        # tic-tac (8.º de 120)
    for i, t in enumerate(np.arange(0, tres, 0.5)):                                            # pulso: bombo + bajo
        P.pon(t, kick(0.8)); P.pon(t + 0.25, bajo([45, 45, 48, 43][(i // 2) % 4], 0.22, 500))
    P.pon(0, pad([57, 60, 64], tres, 900, 0.3))
    t = tres; vel = 4.0; k = 0                                                                  # los años: cada vez más rápido
    while t < cin2: P.pon(t, tic(k % 2 == 0)); k += 1; q = (t - tres) / (cin2 - tres); vel = 4 + 28 * q * q; t += 1 / vel
    for i, t in enumerate(np.arange(tres, cin2, 0.125)):
        if i % 2 == 0: P.pon(t, kick(0.9))
        P.pon(t, bajo([45, 57, 48, 60, 43, 55, 47, 59][i % 8], 0.11, 900)); P.pon(t, pluck(69 + (i * 5) % 12, 0.12, 4000), 0.6)
    P.pon(cin2 - 1.2, riser(1.2, 0.45)); P.pon(cin2, kick(1.3))
    P.pon(cin2, pad([45, 52, 57], y - cin2, 1500, 0.02), 1.2)                                   # 54 días: grave y pesado
    for i, t in enumerate(np.arange(y, para - 0.05, 0.15)): P.pon(t, pluck([72, 76, 79, 84][i % 4], 0.14, 5000), 0.9)  # la tarjeta: brillo ascendente
    P.pon(para + 0.7, pad([60, 64, 67, 72], D - para - 0.7, 3000, 0.05), 1.3)                  # silencio al pararse el reloj y acorde final
    for i, t in enumerate(np.arange(para + 0.7, D, 0.25)): P.pon(t, pluck([72, 76, 79, 76][i % 4], 0.2, 3500), 0.7)
    return P.x

def silbido(m, d, g=0.16):  # silbido del Oeste: seno con vibrato y algo de aire
    n = int(d * SR); t = np.arange(n) / SR; f = nota(m) * (1 + 0.012 * np.sin(2 * np.pi * 5.8 * t) * np.minimum(1, t / 0.25)); ph = 2 * np.pi * np.cumsum(f) / SR
    return g * (np.sin(ph) + 0.05 * hp(rng.standard_normal(n), 3000)) * env(n, 0.04, 99, 1, 0.08)
def guitarra(m, d=0.6, g=0.22): n = int(d * SR); x = saw(nota(m), n) * 0.6 + sq(nota(m) * 2, n) * 0.2; return g * lp(x * env(n, 0.002, 0.25, 0, 0.05), 2200)
def oeste(cues):  # «EL ÚLTIMO CROISSANT»: duelo → silencio congelado → cajita de música → pelea cómica → vals final
    D = cues['fin'] + 0.5; P = Pista(D); reb, duelo, salto, freeze, choque, sen = cues['reb'], cues['duelo'], cues['salto'], cues['freeze'], cues['choque'], cues['sen']
    P.pon(0, pad([45, 52, 57, 64], reb, 2500, 0.01), 1.4); P.pon(0, silbido(81, reb - 0.1, 0.2))
    for i, t in enumerate(np.arange(0, reb, 0.09)): P.pon(t, guitarra([45, 52, 57, 52][i % 4], 0.2, 0.15))
    src = P.x[:int(reb * SR)][::-1].copy(); n = int((duelo - reb) * SR); idx = np.cumsum(np.linspace(2.5, 0.3, n)).astype(int); idx = idx[idx < len(src)]; P.pon(reb, 0.7 * src[idx])
    mel = [(76, 0.45), (81, 0.45), (76, 0.45), (81, 0.3), (76, 1.2), (72, 0.3), (74, 0.3), (69, 1.0)]; t = duelo + 0.1
    for m, d in mel:
        if t > salto - 0.2: break
        P.pon(t, silbido(m, d * 0.95)); t += d
    for i, t in enumerate(np.arange(duelo, salto, 0.5)): P.pon(t, guitarra([40, 45][i % 2], 0.5, 0.25)); P.pon(t + 0.25, clap(), 0.25)
    P.pon(duelo, pad([40, 47, 52], salto - duelo, 700, 0.5), 1.2)
    for i, t in enumerate(np.arange(salto - 0.3, freeze, 0.06)): P.pon(t, guitarra([52, 57, 64, 69][i % 4], 0.12, 0.12 + 0.1 * (t - salto + 0.3)))
    P.pon(salto - 0.6, riser(0.6 + (freeze - salto), 0.35))
    for i, t in enumerate(np.arange(freeze + 0.25, choque - 0.05, 0.22)): P.pon(t, pluck([84, 88, 91, 88, 86, 89, 93, 89][i % 8], 0.3, 6000), 0.8)  # cajita de música
    P.pon(choque + 0.15, kick(1.3))
    for i, t in enumerate(np.arange(choque + 0.25, sen - 0.15, 0.18)):                        # pelea cómica (um-pa)
        P.pon(t, bajo([45, 45, 52, 52][i % 4] if i % 2 == 0 else 57, 0.14, 900)); 
        if i % 2: P.pon(t, clap(), 0.4)
        if i % 4 == 0: P.pon(t, silbido(81 + (i // 4) % 3 * 2, 0.15, 0.12))
    for i, t in enumerate(np.arange(sen, D, 0.3)):                                             # vals final
        P.pon(t, pluck([60, 67, 64, 60, 65, 69, 65, 60][i % 8] + (12 if i % 3 else 0), 0.35, 3000), 0.8 if i % 3 == 0 else 0.5)
    P.pon(sen, pad([60, 64, 67], D - sen, 2000, 0.3), 0.9)
    return P.x

def terror(cues):  # «03:33»: zumbido, latido que se acelera, golpes con los avisos, silencio con la luz, final cómico
    D = cues['fin'] + 0.5; P = Pista(D); luz, con = cues['luz'], cues['con']
    n = int(luz * SR); t = np.arange(n) / SR; dr = 0.22 * (np.sin(2 * np.pi * 41 * t) + 0.5 * np.sin(2 * np.pi * 43.5 * t)) * np.minimum(1, t / 1.0); P.pon(0, dr)
    P.pon(0, cuerdas(80, luz, 0.025, 6000)); P.pon(2.0, cuerdas(81, luz - 2.0, 0.02, 6000))           # cuerdas agudas disonantes
    tt = 0.3
    while tt < luz - 0.05: P.pon(tt, kick(0.75)); P.pon(tt + 0.18, kick(0.45)); q = tt / luz; tt += 1.0 - 0.6 * q   # latido que se acelera
    P.pon(luz - 1.5, riser(1.5, 0.45))
    for i, t0 in enumerate(np.arange(con, D, 0.22)): P.pon(t0, pluck([67, 64, 60, 64, 67, 72][i % 6], 0.18, 3500), 0.9 if i % 2 == 0 else 0.6)  # cómico
    P.pon(con, bajo(36, 0.3, 500)); P.pon(con + 0.44, bajo(43, 0.3, 500))
    return P.x

def acordeon(ms, d, g=0.05): n = int(d * SR); t = np.arange(n) / SR; x = sum(sq(nota(m), n) * (1 + 0.3 * np.sin(2 * np.pi * 6 * t)) for m in ms); return g * lp(x * env(n, 0.02, 99, 1, 0.03), 2500)
def carrera(cues):  # «países»: ritmo de carrera con un toque de cada país, frenazo en España y subidón final
    D = cues['fin'] + 0.5; P = Pista(D); b = 0.25; it, jp, us, fr, es, ahora, pero, treinta = (cues[k] for k in ('it', 'jp', 'us', 'fr', 'es', 'ahora', 'pero', 'treinta'))
    for i, t in enumerate(np.arange(0, ahora, b)):                                               # base de carrera
        if i % 2 == 0: P.pon(t, kick(0.85))
        P.pon(t, hat(), 0.5); 
        if i % 4 == 2: P.pon(t, clap(), 0.6)
    for t in np.arange(0, it, 0.125): P.pon(t, pluck(76, 0.1, 5000), 0.5)                          # gancho: tic-tac agudo
    P.pon(it - 0.6, riser(0.6, 0.35))
    for i, t in enumerate(np.arange(it, jp, 0.0625)): P.pon(t, pluck([76, 79, 84, 79][(i // 2) % 4], 0.07, 6000), 0.7)        # Italia: mandolina (trémolo)
    for i, t in enumerate(np.arange(jp, us, 0.25)): P.pon(t, pluck([69, 71, 74, 76, 79, 76, 74, 71][i % 8], 0.35, 3500), 1.0)  # Japón: pentatónica
    for i, t in enumerate(np.arange(us, fr, 0.25)): P.pon(t, 0.6 * np.tanh(4 * guitarra([40, 40, 43, 45][(i // 2) % 4], 0.24, 0.5)))  # EE. UU.: rock
    for i, t in enumerate(np.arange(fr, es, 0.5)): P.pon(t, acordeon([[57, 61, 64], [55, 59, 62]][i % 2], 0.48))              # Francia: acordeón
    for i, t in enumerate(np.arange(es, ahora, 0.125)): P.pon(t, guitarra([52, 56, 59, 64][i % 4], 0.12, 0.2)); P.pon(t, clap(), 0.25 if i % 2 else 0)  # España: rasgueo y palmas
    src = P.x[int((ahora - 1.0) * SR):int(ahora * SR)].copy(); n = int(0.6 * SR); idx = np.cumsum(np.linspace(1.0, 0.05, n)).astype(int); idx = idx[idx < len(src)]; P.pon(ahora, 0.8 * src[idx])  # frenazo de cinta
    P.pon(pero - 0.2, riser(treinta - pero + 0.2, 0.35))
    for i, t in enumerate(np.arange(treinta, D, 0.125)):                                          # subidón final
        if i % 4 == 0: P.pon(t, kick(1.0))
        if i % 8 == 4: P.pon(t, clap(), 0.8)
        P.pon(t, hat(), 0.5); P.pon(t, guitarra([52, 56, 59, 64, 68, 64, 59, 56][i % 8], 0.12, 0.18))
    P.pon(treinta, pad([52, 56, 59, 64], D - treinta, 3000, 0.02), 1.3)
    return P.x

def caoscalma(cues):  # «antes y después»: caos acelerado y disonante → frenazo → groove tranquilo y alegre
    D = cues['fin'] + 0.5; P = Pista(D); hasta, calma = cues['hasta'], cues['calma']
    for i, t in enumerate(np.arange(0, hasta, 0.1)):
        if i % 2 == 0: P.pon(t, kick(0.8))
        P.pon(t, hat(), 0.6); P.pon(t, bajo([45, 46, 45, 51][(i // 4) % 4], 0.09, 1200), 0.8)
        if i % 3 == 0: P.pon(t, pluck(69 + (i * 7) % 13, 0.08, 6000), 0.5)
    P.pon(0, pad([57, 58, 63], hasta, 1500, 0.2), 1.1)
    src = P.x[int((hasta - 0.8) * SR):int(hasta * SR)].copy(); n = int(0.5 * SR); idx = np.cumsum(np.linspace(1.0, 0.05, n)).astype(int); idx = idx[idx < len(src)]; P.pon(hasta, 0.8 * src[idx])
    for i, t in enumerate(np.arange(hasta + 0.35, calma, 0.22)): P.pon(t, pluck([72, 76, 79, 84, 79, 76, 72, 67][i % 8], 0.2, 5000), 0.9)   # tarjetas: tac tac
    mayor = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]]
    for i, t in enumerate(np.arange(calma, D, 0.25)):
        a = mayor[(i // 8) % 4]
        if i % 4 == 0: P.pon(t, kick(0.7))
        if i % 4 == 2: P.pon(t, clap(), 0.5)
        P.pon(t, hat(), 0.35); 
        if i % 2 == 1: P.pon(t, bajo(a[0] - 12, 0.22, 700))
        P.pon(t, pluck(a[1 + i % 3] + 12, 0.25, 3500), 0.7)
    P.pon(calma, pad([60, 64, 67], D - calma, 2500, 0.3), 1.0)
    return P.x

def pacobar(cues):  # «El bar de Paco»: lluvia y guitarra triste → corte → tensión → tac tac → rumba alegre → subidón
    D = cues['fin'] + 0.5; P = Pista(D); abuelo, tu, mes, arranca = cues['abuelo'], cues['tu'], cues['mes'], cues['arranca']
    n = int(mes * SR); P.pon(0, 0.012 * lp(hp(rng.standard_normal(n), 1500), 4000) * np.minimum(1, np.arange(n) / SR / 0.5))  # lluvia
    for i, t in enumerate(np.arange(0, abuelo - 0.1, 0.42)): P.pon(t, guitarra([57, 64, 60, 64, 55, 62, 59, 62][i % 8], 0.6, 0.16))
    P.pon(abuelo, kick(1.1)); P.pon(abuelo + 0.2, pad([45, 52, 57], tu - abuelo - 0.2, 900, 0.3), 1.0)
    for i, t in enumerate(np.arange(tu + 0.3, mes, 0.22)): P.pon(t, pluck([72, 76, 79, 84, 79, 76][i % 6], 0.2, 5000), 0.9)
    P.pon(mes - 0.6, riser(0.6, 0.4))
    for i, t in enumerate(np.arange(mes + 0.1, D, 0.125)):                                    # rumba
        if i % 8 in (0, 3, 6): P.pon(t, kick(0.8))
        if i % 4 == 2: P.pon(t, clap(), 0.7)
        P.pon(t, guitarra([52, 56, 59, 64, 57, 61, 64, 69][(i // 8) % 2 * 4 + i % 4], 0.12, 0.17))
    P.pon(arranca, kick(1.3)); P.pon(arranca, pad([52, 56, 59, 64], D - arranca, 3000, 0.02), 1.3)
    return P.x

def viernes(cues):  # «Viernes, 14:59»: golpe + tensión, frenesí de cocina, silencio en «Hola, papá», final tierno
    D = cues['fin'] + 0.5; P = Pista(D); me, fr, y, hola, qu = cues['me'], cues['frenesi'], cues['y'], cues['hola'], cues['quereis']
    P.pon(0, kick(1.2)); P.pon(0, pad([45, 51, 57], fr, 900, 0.05), 1.1)
    for i, t in enumerate(np.arange(0.5, fr, 0.25)): P.pon(t, bajo([45, 45, 48, 45, 50, 45, 48, 44][i % 8], 0.22, 500)); P.pon(t, hat(), 0.4)
    for i, t in enumerate(np.arange(fr, y - 0.1, 0.125)):
        P.pon(t, bajo([45, 45, 57, 45, 48, 45, 60, 47][i % 8], 0.11, 900))
        if i % 4 == 0: P.pon(t, kick(0.9))
        if i % 4 == 2: P.pon(t, clap(), 0.8)
        P.pon(t, hat(), 0.8)
        if i % 8 == 6: P.pon(t, tom(130)); P.pon(t + 0.06, tom(100))
    P.pon(y - 0.05, kick(1.2)); P.pon(y, pad([45, 52, 57], hola - y - 0.1, 1200, 0.05), 1.0)
    P.pon(qu - 0.1, pad([60, 64, 67, 72], D - qu, 3000, 0.2), 1.2)
    for i, t in enumerate(np.arange(qu, D, 0.25)): P.pon(t, pluck([72, 76, 79, 84, 79, 76][i % 6], 0.3, 4000), 0.8)
    return P.x

def carrera2(cues):  # como «carrera» pero con el orden de países que diga el vídeo: segs = [[t0, t1, país], ...]
    D = cues['fin'] + 0.5; P = Pista(D); b = 0.25; ahora, pero, treinta = cues['ahora'], cues['pero'], cues['treinta']; t_ini = cues['segs'][0][0]
    suave = cues.get('suave', False)
    for i, t in enumerate(np.arange(0, ahora, b)):
        if suave and t < t_ini: P.pon(t, hat(), 0.25); continue
        if i % 2 == 0: P.pon(t, kick(0.85))
        P.pon(t, hat(), 0.5)
        if i % 4 == 2: P.pon(t, clap(), 0.6)
    for t in np.arange(0, t_ini, 0.5 if suave else 0.125): P.pon(t, pluck(76, 0.1, 5000), 0.2 if suave else 0.5)
    P.pon(t_ini - 0.6, riser(0.6, 0.35))
    for t0, t1, k in cues['segs']:
        if k == 'it':
            for i, t in enumerate(np.arange(t0, t1, 0.0625)): P.pon(t, pluck([76, 79, 84, 79][(i // 2) % 4], 0.07, 6000), 0.7)
        elif k == 'jp':
            for i, t in enumerate(np.arange(t0, t1, 0.25)): P.pon(t, pluck([69, 71, 74, 76, 79, 76, 74, 71][i % 8], 0.35, 3500), 1.0)
        elif k == 'us':
            for i, t in enumerate(np.arange(t0, t1, 0.25)): P.pon(t, 0.6 * np.tanh(4 * guitarra([40, 40, 43, 45][(i // 2) % 4], 0.24, 0.5)))
        elif k == 'fr':
            for i, t in enumerate(np.arange(t0, t1, 0.5)): P.pon(t, acordeon([[57, 61, 64], [55, 59, 62]][i % 2], 0.48))
        elif k == 'es':
            for i, t in enumerate(np.arange(t0, t1, 0.125)): P.pon(t, guitarra([52, 56, 59, 64][i % 4], 0.12, 0.2)); P.pon(t, clap(), 0.25 if i % 2 else 0)
        elif k == 'mx':
            for i, t in enumerate(np.arange(t0, t1, 0.2)): P.pon(t, sum(guitarra(m, 0.18, 0.08) for m in [[55, 59, 62], [50, 54, 57], [55, 59, 62]][(i // 3) % 3]) if i % 3 else bajo([43, 38][(i // 6) % 2], 0.18, 600), 1.0)
            for i, t in enumerate(np.arange(t0, t1, 0.4)): P.pon(t, 0.5 * np.tanh(3 * sum(sq(nota(m), int(0.35 * SR)) * env(int(0.35 * SR), 0.01, 0.3, 0.4, 0.05) for m in [[74, 71], [76, 72], [74, 71], [79, 74]][i % 4])) * 0.06)
        elif k == 'de':
            for i, t in enumerate(np.arange(t0, t1, 0.25)): P.pon(t, bajo([41, 36][(i // 2) % 2], 0.2, 500), 1.2) if i % 2 == 0 else P.pon(t, acordeon([[53, 57, 60], [52, 55, 60]][(i // 4) % 2], 0.2))
    src = P.x[int((ahora - 1.0) * SR):int(ahora * SR)].copy(); n = int(0.6 * SR); idx = np.cumsum(np.linspace(1.0, 0.05, n)).astype(int); idx = idx[idx < len(src)]; P.pon(ahora, 0.8 * src[idx])
    P.pon(pero - 0.2, riser(treinta - pero + 0.2, 0.35))
    for i, t in enumerate(np.arange(treinta, D, 0.125)):
        if i % 4 == 0: P.pon(t, kick(1.0))
        if i % 8 == 4: P.pon(t, clap(), 0.8)
        P.pon(t, hat(), 0.5); P.pon(t, guitarra([52, 56, 59, 64, 68, 64, 59, 56][i % 8], 0.12, 0.18))
    P.pon(treinta, pad([52, 56, 59, 64], D - treinta, 3000, 0.02), 1.3)
    return P.x

def bocina(cues):  # «¿Mano, bocina o tarjeta?»: bossa de bar tranquila → corte seco con la bocina → silencio cómico → misma bossa, más luminosa → remate
    D = cues['fin'] + 0.5; P = Pista(D); corte, vuelve = cues['corte'], cues['vuelve']; b = 0.3
    acordes = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]]; raices = [41, 40, 38, 43]
    def bossa(t0, t1, brillo):
        for i, t in enumerate(np.arange(t0, t1, b)):
            k = (i // 8) % 4; P.pon(t, bajo(raices[k] + (7 if i % 4 == 2 else 0), 0.26, 700), 0.9)
            if i % 8 in (0, 3, 5): P.pon(t, sum(guitarra(m + 12, 0.25, 0.09) for m in acordes[k]))
            P.pon(t, hat(), 0.35 if i % 2 else 0.55); P.pon(t + b / 2, hat(), 0.2)
            if i % 8 in (2, 7): P.pon(t, clap(), 0.25)
            if brillo and i % 4 == 1: P.pon(t, pluck([76, 79, 81, 84, 81, 79, 76, 72][(i // 4) % 8], 0.22, 4500), 0.55)
    P.pon(0, kick(1.0)); bossa(0.0, corte - 0.02, False)
    P.x[int(corte * SR):int(vuelve * SR)] = 0
    P.pon(vuelve, kick(0.8)); bossa(vuelve, cues['fin'] - 0.6, True)
    f = cues['fin'] - 0.6; P.pon(f, kick(1.1)); P.pon(f, sum(guitarra(m + 12, 1.0, 0.1) for m in [53, 57, 60, 64, 67])); P.pon(f, pad([53, 60, 64, 69], 1.0, 2500, 0.02), 1.0)
    return P.x

def bocina2(cues):  # v2: groove rápido → stab y tensión con la bocina → corte seco → silencio → pizzicato cómico con la ficha → groove alegre → remate
    D = cues['fin'] + 0.5; P = Pista(D); o, una, boom, ficha, o2 = cues['o'], cues['una'], cues['boom'], cues['ficha'], cues['o2']; b = 0.2
    acordes = [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]]; raices = [41, 43, 40, 45]
    def groove(t0, t1, brillo):
        for i, t in enumerate(np.arange(t0, t1, b)):
            k = (i // 8) % 4; P.pon(t, bajo(raices[k] + (12 if i % 4 == 2 else 0), 0.18, 900), 0.9)
            if i % 4 == 0: P.pon(t, kick(0.85))
            if i % 4 == 2: P.pon(t, clap(), 0.6)
            P.pon(t, hat(), 0.5); P.pon(t + b / 2, hat(), 0.25)
            if i % 8 in (1, 4, 6): P.pon(t, sum(guitarra(m + 12, 0.16, 0.08) for m in acordes[k]))
            if brillo and i % 2 == 1: P.pon(t, pluck([76, 79, 81, 84, 81, 79, 76, 79][(i // 2) % 8], 0.15, 5000), 0.5)
    groove(0.0, o, False)
    P.pon(una, kick(1.3)); P.pon(una, pad([40, 47, 52, 55], boom - una, 1500, 0.02), 1.4)
    for i, t in enumerate(np.arange(una, boom - 0.05, 0.1)): P.pon(t, tom(90 + i * 6), 0.35 + 0.03 * i)
    P.x[int(boom * SR):] = 0
    for i, t in enumerate(np.arange(ficha, o2 - 0.1, 0.4)): P.pon(t, pluck([60, 64, 67, 64, 62, 65, 69, 65][i % 8], 0.18, 2500), 0.8)
    P.pon(o2, kick(0.9)); groove(o2, cues['fin'] - 0.6, True)
    f = cues['fin'] - 0.6; P.pon(f, kick(1.2)); P.pon(f, sum(guitarra(m + 12, 1.0, 0.1) for m in [53, 57, 60, 64, 69])); P.pon(f, pad([53, 60, 64, 69], 1.0, 2500, 0.02), 1.0)
    return P.x

def chip(m, d, g=0.09, ciclo=0.25):  # onda cuadrada de pulso, sonido 8 bits
    n = int(d * SR); t = np.arange(n) / SR; x = np.where((t * nota(m)) % 1 < ciclo, 1.0, -1.0); return g * x * env(n, 0.002, d * 0.7, 0.3, 0.02)
def tri(m, d, g=0.18): n = int(d * SR); t = np.arange(n) / SR; ph = (t * nota(m)) % 1; return g * (4 * np.abs(ph - 0.5) - 1) * env(n, 0.002, d, 0.6, 0.02)
def ruido8(d, g=0.12): n = int(d * SR); x = np.repeat(rng.choice([-1.0, 1.0], n // 40 + 1), 40)[:n]; return g * x * env(n, 0.001, d * 0.5, 0, 0.01)
def juego(cues):  # «Si pedir en un bar fuera un videojuego»: chiptune por niveles, música de jefe, cofre y fanfarria
    D = cues['fin'] + 0.5; P = Pista(D); n1, n2, n3, jefe, cofre, win = cues['n1'], cues['n2'], cues['n3'], cues['jefe'], cues['cofre'], cues['win']; b = 0.15
    def nivel(t0, t1, mel, bajo_, tempo=b, g=1.0):
        for i, t in enumerate(np.arange(t0, t1, tempo)):
            P.pon(t, chip(mel[i % len(mel)], tempo * 0.9, 0.07 * g, 0.25 if i % 8 < 4 else 0.125))
            if i % 2 == 0: P.pon(t, tri(bajo_[(i // 4) % len(bajo_)], tempo * 1.8, 0.16 * g))
            if i % 4 == 0: P.pon(t, ruido8(0.05, 0.1)); 
            if i % 4 == 2: P.pon(t, ruido8(0.1, 0.12))
    for i, m in enumerate([72, 76, 79, 84]): P.pon(0.05 + i * 0.07, chip(m, 0.09, 0.08))
    nivel(0.4, n1, [72, 0, 76, 79, 76, 72, 74, 76], [48, 43])
    nivel(n1, n2, [76, 79, 84, 79, 81, 79, 76, 72], [48, 53, 55, 48])
    nivel(n2, n3, [69, 72, 76, 72, 74, 71, 67, 71], [45, 50, 52, 45], 0.14)
    nivel(n3, jefe, [64, 67, 70, 67, 63, 67, 70, 72], [40, 43, 46, 40], 0.13)
    for i, t in enumerate(np.arange(jefe, cofre, 0.11)):
        P.pon(t, chip([57, 60, 63, 60, 58, 61, 64, 61][i % 8], 0.1, 0.08, 0.5)); P.pon(t, tri([33, 33, 36, 34][(i // 4) % 4], 0.2, 0.2))
        if i % 2 == 0: P.pon(t, ruido8(0.06, 0.13))
        if i % 8 == 0: P.pon(t, chip(81 + (i // 8) % 2, 0.3, 0.05, 0.5))
    for i in range(10): P.pon(cofre + i * 0.06, chip(72 + [0, 4, 7, 12, 16, 19, 24, 19, 24, 28][i], 0.1, 0.06))
    nivel(cofre + 0.65, win, [79, 84, 88, 84, 86, 84, 79, 76], [48, 55, 53, 55], 0.12, 1.1)
    for i, (m, d) in enumerate([(72, 0.12), (76, 0.12), (79, 0.12), (84, 0.3), (79, 0.12), (84, 0.6)]): P.pon(win + sum(x[1] for x in [(72, 0.12), (76, 0.12), (79, 0.12), (84, 0.3), (79, 0.12), (84, 0.6)][:i]), chip(m, d, 0.1))
    P.pon(win, tri(48, 1.4, 0.2)); P.pon(win + 0.66, tri(43, 0.3, 0.2)); P.pon(win + 0.96, tri(48, 1.0, 0.22))
    return P.x

def formas(cues):  # «5 formas de pedir la cuenta»: suspense con tic-tac → concurso con golpe en cada tiempo → redoble → fanfarria
    D = cues['fin'] + 0.5; P = Pista(D); s = cues['s']; s5, treinta = cues['s5'], cues['treinta']; b = 0.18
    P.pon(0, pad([45, 52, 57, 60], s[0], 900, 0.3), 0.35)
    for i, t in enumerate(np.arange(0.0, s[0], 0.5)): P.pon(t, pluck(81 if i % 2 == 0 else 76, 0.04, 3000), 0.12)
    P.pon(s[0] - 0.5, riser(0.5, 0.18))
    acordes = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]; raiz = [45, 41, 43, 40]
    for i, t in enumerate(np.arange(s[0], s5 - 0.05, b)):
        k = (i // 8) % 4; P.pon(t, bajo(raiz[k] + (12 if i % 4 == 2 else 0), 0.16, 900), 0.9)
        if i % 4 == 0: P.pon(t, kick(0.85))
        if i % 4 == 2: P.pon(t, clap(), 0.6)
        P.pon(t, hat(), 0.45)
        if i % 8 in (0, 3, 6): P.pon(t, sum(pluck(m + 12, 0.14, 4500) for m in acordes[k]), 0.8)
    for t0 in cues['golpes']: P.pon(t0, kick(1.3)); P.pon(t0, sum(guitarra(m + 12, 0.5, 0.08) for m in [57, 64, 69]))
    P.pon(s5, pad([45, 48, 52], treinta - s5, 1200, 0.1), 1.0)
    for t in np.arange(s5, treinta - 0.05, 0.25): P.pon(t, tom(110), 0.35)
    for i, (m, d) in enumerate([(69, 0.12), (73, 0.12), (76, 0.12), (81, 0.5)]): P.pon(treinta + i * 0.12, sum(guitarra(x, d + 0.2, 0.1) for x in [m, m - 12]))
    P.pon(treinta, kick(1.3)); P.pon(treinta, pad([57, 61, 64, 69], D - treinta, 3000, 0.02), 1.2)
    for i, t in enumerate(np.arange(treinta + 0.5, D, b)):
        P.pon(t, bajo([45, 45, 52, 45, 50, 50, 57, 50][i % 8], 0.16, 900), 0.9); P.pon(t, hat(), 0.4)
        if i % 4 == 0: P.pon(t, kick(0.9))
        if i % 4 == 2: P.pon(t, clap(), 0.6)
    return P.x

def rapida(cues):  # «forma más rápida de llamar al camarero»: fondo suave en el gancho → swing de concurso → corte seco en el silbido → redoble → fanfarria
    D = cues['fin'] + 0.5; P = Pista(D); s = cues['s']; s5, veinte, error = cues['s5'], cues['veinte'], cues['error']; b = 0.2
    P.pon(0, pad([48, 55, 60, 64], s[0], 900, 0.3), 0.3)
    for i, t in enumerate(np.arange(0.0, s[0], 0.5)): P.pon(t, pluck(84 if i % 2 == 0 else 79, 0.04, 3000), 0.1)
    P.pon(s[0] - 0.5, riser(0.5, 0.16))
    acordes = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; raiz = [48, 45, 41, 43]
    for i, t in enumerate(np.arange(s[0], s5 - 0.05, b)):
        if entre_(t, error - 0.05, error + 0.7): continue
        k = (i // 8) % 4; sw = 0.04 if i % 2 else 0; P.pon(t + sw, bajo(raiz[k] + (7 if i % 4 == 2 else 0), 0.18, 800), 0.9)
        if i % 4 == 0: P.pon(t, kick(0.8))
        if i % 4 == 2: P.pon(t, clap(), 0.55)
        P.pon(t + sw, hat(), 0.4)
        if i % 8 in (1, 4, 6): P.pon(t + sw, sum(guitarra(m + 12, 0.15, 0.07) for m in acordes[k]))
    for t0 in cues['golpes']: P.pon(t0, kick(1.2)); P.pon(t0, sum(guitarra(m + 12, 0.45, 0.08) for m in [60, 67, 72]))
    P.pon(s5, pad([48, 51, 55], veinte - s5, 1200, 0.1), 0.9)
    for t in np.arange(s5, veinte - 0.05, 0.25): P.pon(t, tom(115), 0.32)
    for i, m in enumerate([72, 76, 79, 84]): P.pon(veinte + i * 0.12, sum(guitarra(x, 0.4, 0.1) for x in [m, m - 12]))
    P.pon(veinte, kick(1.3)); P.pon(veinte, pad([60, 64, 67, 72], D - veinte, 3000, 0.02), 1.1)
    for i, t in enumerate(np.arange(veinte + 0.5, D, b)):
        P.pon(t, bajo([48, 48, 55, 48, 53, 53, 60, 53][i % 8], 0.18, 900), 0.9); P.pon(t, hat(), 0.4)
        if i % 4 == 0: P.pon(t, kick(0.85))
        if i % 4 == 2: P.pon(t, clap(), 0.55)
    return P.x
def entre_(t, a, b): return a <= t < b

def pov(cues):  # «POV: camarero un sábado»: bossa de bar que se acelera y desafina con el estrés → corte seco → groove tranquilo y cálido
    D = cues['fin'] + 0.5; P = Pista(D); caos, pero, calma = cues['caos'], cues['pero'], cues['calma']
    acordes = [[57, 60, 64, 67], [55, 59, 62, 65], [53, 57, 60, 64], [52, 56, 59, 62]]; raiz = [45, 43, 41, 40]
    t = 0.0; i = 0
    while t < pero - 0.05:
        b = 0.3 - 0.15 * min(1, t / caos); k = (i // 8) % 4; tension = min(1, t / (pero - 0.3))
        P.pon(t, bajo(raiz[k] + (7 if i % 4 == 2 else 0), b * 0.9, 700), 0.8)
        if i % 8 in (0, 3, 5): P.pon(t, sum(guitarra(m + 12 + (0.3 * tension if i % 2 else 0), b * 0.9, 0.07) for m in acordes[k]))
        P.pon(t, hat(), 0.3 + 0.3 * tension)
        if t > caos * 0.6 and i % 2 == 0: P.pon(t, kick(0.5 + 0.5 * tension))
        t += b; i += 1
    P.pon(cues['caos'] - 0.8, riser(0.8 + pero - caos, 0.25))
    P.x[int(pero * SR):int(calma * SR)] = 0
    for i, t in enumerate(np.arange(calma, D - 0.6, 0.3)):
        k = (i // 8) % 4; P.pon(t, bajo(raiz[k], 0.27, 700), 0.8)
        if i % 8 in (0, 3, 5): P.pon(t, sum(guitarra(m + 12, 0.3, 0.07) for m in acordes[k]))
        P.pon(t, hat(), 0.3)
        if i % 4 == 1: P.pon(t, pluck([76, 79, 81, 84][(i // 4) % 4], 0.25, 4000), 0.4)
    f = D - 0.6; P.pon(f, sum(guitarra(m + 12, 1.0, 0.1) for m in [57, 61, 64, 69]))
    return P.x

def misterio(cues):  # «el señor de la mesa 7»: caos de bar → noir con contrabajo en pizzicato y escobillas → «bonk» en cada teoría → silencio y subida en el descubrimiento → jazz cálido
    D = cues['fin'] + 0.5; P = Pista(D); inv, rev, prueba = cues['inv'], cues['rev'], cues['prueba']
    for i, t in enumerate(np.arange(0, inv, 0.2)): P.pon(t, hat(), 0.4); P.pon(t, bajo([45, 45, 52, 50][(i // 2) % 4], 0.18, 700), 0.5) if i % 2 == 0 else None
    walk = [45, 48, 50, 51, 52, 55, 53, 50, 45, 47, 48, 52, 50, 48, 47, 44]
    for i, t in enumerate(np.arange(inv, rev - 0.1, 0.32)):
        P.pon(t, pluck(walk[i % 16] - 12, 0.28, 900), 2.2)
        n = int(0.12 * SR); P.pon(t + 0.16, 0.05 * lp(rng.standard_normal(n), 3000) * env(n, 0.01, 0.1), 0.8)
        if i % 4 == 0: P.pon(t, pad([57, 60, 64], 1.2, 1100, 0.2), 0.25)
    for t0 in cues['bonks']: P.pon(t0, tom(70), 1.2); P.pon(t0 + 0.08, tom(55), 1.0)
    P.pon(rev - 0.1, pad([45, 51, 57], prueba - rev + 0.1, 900, 0.5), 0.8); P.pon(prueba - 1.0, riser(1.0, 0.25))
    acordes = [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]]
    for i, t in enumerate(np.arange(prueba, D - 0.6, 0.3)):
        k = (i // 4) % 4; P.pon(t, bajo([45, 50, 43, 48][k], 0.28, 800), 0.8); P.pon(t + (0.06 if i % 2 else 0), hat(), 0.3)
        if i % 4 in (0, 2): P.pon(t, sum(guitarra(m + 12, 0.28, 0.06) for m in acordes[k]))
    f = D - 0.6; P.pon(f, sum(guitarra(m + 12, 1.0, 0.08) for m in [57, 61, 64, 69]))
    return P.x


def crujido(d, g=0.05):  # vinilo: siseo suave + chasquidos sueltos
    n = int(d * SR); x = lp(rng.standard_normal(n), 3000) * 0.15; idx = rng.integers(0, n, int(d * 18)); x[idx] += rng.uniform(-1, 1, len(idx)) * 3; return g * hp(x, 400)
def rebobina(d=0.35, g=0.35):  # cinta que rebobina: ruido con barrido hacia abajo
    n = int(d * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); fc = 7000 * (1 - t / d) ** 2 + 400; return g * hp(lp(x, fc), 300) * np.sin(np.pi * t / d)
def decadas(cues):  # «Así se pedía en 1950…»: swing de gramófono → synth-pop 80 → pitidos 2000 → lo-fi 2020 → final brillante
    D = cues['fin'] + 0.5; P = Pista(D); tap = cues['tap']
    for t0, t1, k in cues['segs']:
        if k == 'g':  # gancho y 1950: swing de gramófono, suave al principio
            sw = 0.36; acordes = [[57, 61, 64, 67], [50, 54, 57, 60], [52, 56, 59, 62], [57, 61, 64, 67]]
            for i, t in enumerate(np.arange(t0, t1, sw)):
                k4 = (i // 4) % 4; P.pon(t, lp(tri([45, 49, 52, 54, 50, 54, 57, 59, 52, 56, 59, 56, 45, 49, 52, 49][i % 16] - 12, sw * 0.9, 0.5), 900), 1.0)
                P.pon(t + sw * 0.66, hat(), 0.18); P.pon(t, hat(), 0.12)
                if i % 2 == 1: P.pon(t, lp(sum(pluck(m, 0.2, 2200) for m in acordes[k4]), 1800), 0.7)
                if i % 8 == 6: P.pon(t, lp(silbido([69, 72, 76, 74][(i // 8) % 4], 0.5, 0.05), 2500))
            P.pon(t0, crujido(t1 - t0, 0.06))
        elif k == '80':
            b = 0.25; raiz = [45, 41, 43, 40]
            for i, t in enumerate(np.arange(t0, t1, b / 2)):
                r = raiz[(i // 8) % 4]; P.pon(t, bajo(r + (12 if i % 2 else 0), 0.11, 900), 0.8)
                if i % 4 == 0: P.pon(t, kick(0.9))
                if i % 8 == 4: P.pon(t, clap(), 0.9); P.pon(t, lp(rng.standard_normal(int(0.4 * SR)) * env(int(0.4 * SR), 0.002, 0.35), 3000) * 0.12)
            for j, t in enumerate(np.arange(t0, t1, 1.0)): P.pon(t, pad([[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]][j % 4], 1.0, 2200, 0.05), 0.9)
        elif k == '00':
            for i, t in enumerate(np.arange(t0, t1, 0.125)):
                if i % 4 == 0: P.pon(t, kick(0.85))
                P.pon(t, hat(), 0.3); P.pon(t, chip([76, 79, 83, 79, 76, 72, 74, 79][i % 8], 0.1, 0.07))
                if i % 8 == 4: P.pon(t, clap(), 0.5)
        elif k == '20':
            for i, t in enumerate(np.arange(t0, t1, 0.4)):
                if i % 4 in (0, 3): P.pon(t + 0.03, kick(0.6))
                if i % 4 == 2: P.pon(t + 0.05, clap(), 0.35)
                P.pon(t + 0.2, hat(), 0.15)
            for j, t in enumerate(np.arange(t0, t1, 1.6)): P.pon(t, pad([[53, 57, 60, 64], [50, 53, 57, 60]][j % 2], 1.6, 900, 0.2), 1.1)
            P.pon(t0, crujido(t1 - t0, 0.03))
        elif k == 'ya':
            P.pon(t0, pad([48, 55, 60], tap - t0, 1500, 0.1), 0.6)
            for i, t in enumerate(np.arange(t0, tap, 0.5)): P.pon(t, pluck(79, 0.05, 4000), 0.15)
            P.pon(tap - 0.5, riser(0.5, 0.2)); P.pon(tap, kick(1.2)); P.pon(tap, pad([60, 64, 67, 72], D - tap, 3200, 0.02), 1.2)
            for i, m in enumerate([72, 76, 79, 84]): P.pon(tap + i * 0.1, sum(guitarra(x, 0.35, 0.09) for x in [m, m - 12]))
            for i, t in enumerate(np.arange(tap + 0.4, D, 0.125)):
                if i % 4 == 0: P.pon(t, kick(0.9))
                if i % 8 == 4: P.pon(t, clap(), 0.7)
                P.pon(t, hat(), 0.4); P.pon(t, guitarra([60, 64, 67, 72, 76, 72, 67, 64][i % 8], 0.12, 0.13))
        if t0 > 0.5: P.pon(t0 - 0.2, rebobina(0.35, 0.3))
    return P.x
def boing(d=0.45, g=0.35):  # muelle cómico: seno que sube y baja con vibrato rápido
    n = int(d * SR); t = np.arange(n) / SR; f = 220 + 520 * np.sin(np.pi * t / d) + 40 * np.sin(2 * np.pi * 18 * t); return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.005, d * 0.7, 0, 0.05)
def raros(cues):  # «camareros más raros del mundo»: koto suave → polka con montaña rusa → vals que se apaga en la oscuridad → chiptune robot → repaso → espera → final brillante
    D = cues['fin'] + 0.5; P = Pista(D); tap = cues['tap']
    for t0, t1, k in cues['segs']:
        if k == 'jp':
            pen = [69, 72, 74, 76, 79, 81, 79, 76, 74, 72, 74, 76]
            for i, t in enumerate(np.arange(t0, t1, 0.25)):
                v = min(1.0, 0.35 + t / 1.6); P.pon(t, pluck(pen[i % 12], 0.4, 3200), 0.9 * v)
                if t > 1.0:
                    if i % 4 == 0: P.pon(t, kick(0.7))
                    if i % 4 == 2: P.pon(t, tom(140), 0.5)
                    P.pon(t + 0.125, hat(), 0.25)
            P.pon(t0, pad([57, 64, 69], t1 - t0, 1400, 0.5), 0.8)
            m = cues['mono']; P.pon(m, boing(0.45, 0.4)); P.pon(m, kick(1.1)); P.pon(m, clap(), 0.8); P.pon(m + 0.12, tom(110), 0.7); P.pon(m + 0.24, tom(90), 0.7)
        elif k == 'de':
            for i, t in enumerate(np.arange(t0, t1, 0.25)):
                if i % 2 == 0: P.pon(t, bajo([45, 40][(i // 4) % 2], 0.2, 420), 1.4)
                else: P.pon(t, acordeon([[57, 61, 64], [56, 59, 64]][(i // 4) % 2], 0.2), 1.1)
                if i % 2 == 0: P.pon(t, kick(0.6))
                P.pon(t + 0.125, hat(), 0.2)
            a, b = cues['comida'], cues['rusa']; n = int((b - a) * SR); tt = np.arange(n) / SR; q = tt / (b - a)
            f = 300 + 500 * (1 - q) + 140 * np.sin(2 * np.pi * (2.25 * q ** 1.6))
            P.pon(a, 0.05 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, tt / 0.2) * (1 - q * 0.5))
        elif k == 'fr':
            osc = cues['oscuras']
            for i, t in enumerate(np.arange(t0, osc - 0.05, 0.3)):
                P.pon(t, bajo(45 if i % 3 == 0 else 52, 0.25, 500), 1.0) if i % 3 == 0 else P.pon(t, acordeon([[57, 60, 64], [57, 60, 64], [56, 59, 64]][(i // 3) % 3], 0.26), 1.2)
            P.pon(osc, kick(1.0)); P.pon(osc, pad([33, 40], t1 - osc, 300, 0.3), 1.6)
            for t in np.arange(osc + 0.5, t1 - 0.1, 0.75): P.pon(t, kick(0.35)); P.pon(t + 0.16, kick(0.22))
        elif k == 'cn':
            arp = [69, 72, 76, 79, 81, 79, 76, 72]
            for i, t in enumerate(np.arange(t0, t1, 0.125)):
                P.pon(t, chip(arp[i % 8] + (12 if (i // 16) % 2 else 0), 0.1, 0.07))
                if i % 4 == 0: P.pon(t, kick(0.85))
                if i % 8 == 4: P.pon(t, clap(), 0.6)
                if i % 2 == 0: P.pon(t, hat(), 0.3)
                if i % 4 == 0: P.pon(t, bajo([45, 45, 41, 43][(i // 8) % 4], 0.2, 700), 0.9)
        elif k == 'repaso':
            for j, t in enumerate(cues['flashes']): P.pon(t, tom(160 - j * 18), 0.9); P.pon(t, kick(0.7))
            P.pon(t0, riser(t1 - t0, 0.25))
        elif k == 'es':
            for i, t in enumerate(np.arange(t0, t1, 0.4)): P.pon(t, pluck([64, 62, 60, 59][i % 4], 0.3, 1800), 0.6); P.pon(t + 0.2, hat(), 0.12)
        elif k == 'ya':
            P.pon(t0, pad([48, 55, 60], tap - t0, 1500, 0.1), 0.6)
            for i, t in enumerate(np.arange(t0, tap, 0.25)): P.pon(t, pluck(79, 0.05, 4000), 0.15)
            P.pon(tap - 0.5, riser(0.5, 0.22)); P.pon(tap, kick(1.2)); P.pon(tap, pad([60, 64, 67, 72], D - tap, 3200, 0.02), 1.2)
            for i, m in enumerate([72, 76, 79, 84]): P.pon(tap + i * 0.1, sum(guitarra(x, 0.35, 0.09) for x in [m, m - 12]))
            for i, t in enumerate(np.arange(tap + 0.4, D, 0.125)):
                if i % 4 == 0: P.pon(t, kick(0.9))
                if i % 8 == 4: P.pon(t, clap(), 0.7)
                P.pon(t, hat(), 0.4); P.pon(t, guitarra([60, 64, 67, 72, 76, 72, 67, 64][i % 8], 0.12, 0.13))
    return P.x
def cascabel(g=0.1):  # cascabeles navideños: ráfaga de ruido agudo con trémolo
    n = int(0.14 * SR); t = np.arange(n) / SR; x = hp(rng.standard_normal(n), 5500) * (0.6 + 0.4 * np.sin(2 * np.pi * 40 * t)); return g * x * env(n, 0.003, 0.05)
def campana(m, d=0.6, g=0.1):  # campanilla: parciales inarmónicos que se apagan
    n = int(d * SR); t = np.arange(n) / SR; f = nota(m); x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2.756 * f * t) * np.exp(-t * 6) + 0.25 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 12); return g * x * np.exp(-t * 4.5)
def rasgueo(ms, g=0.1, sep=0.012):  # acorde de guitarra rasgueado (cada cuerda un pelín después)
    n = int(0.5 * SR); y = np.zeros(n + int(sep * SR * len(ms)) + 1)
    for i, m in enumerate(ms): k = int(i * sep * SR); y[k:k + n] += guitarra(m, 0.5, 1.0)[:n]
    return g * y
def loteria(cues):  # «Lotería en Sevilla»: guitarra andaluza y cascabeles suaves → palmas por sevillanas con un golpe que sube en cada propina → golpe y muelle en el desmayo → rumba navideña con campanillas → acorde en el pago → fiesta hasta el bucle
    D = cues['fin'] + 0.5; P = Pista(D); he, no, tips, mil, hoy, tap, final = cues['he'], cues['no'], cues['tips'], cues['mil'], cues['hoy'], cues['tap'], cues['final']
    cad = [[57, 64, 69, 72], [55, 62, 67, 71], [53, 60, 65, 69], [52, 59, 64, 68]]   # La m - Sol - Fa - Mi (cadencia andaluza)
    for i, t in enumerate(np.arange(0, he - 0.05, 0.3)):
        v = min(1.0, 0.3 + t / 1.6); ch = cad[(i // 3) % 4]
        P.pon(t, rasgueo(ch if i % 3 == 0 else ch[1:], 0.5 if i % 3 == 0 else 0.25), v); P.pon(t, cascabel(0.08), v)
        if t > 1.0 and i % 3 == 0: P.pon(t, kick(0.6), v)
        if t > 1.0 and i % 3 == 2: P.pon(t, clap(), 0.4 * v)
    for i, t in enumerate(np.arange(he, mil - 0.05, 0.2)):           # palmas por sevillanas sobre Mi
        if i % 3 == 0: P.pon(t, bajo(40, 0.18, 500), 1.0)
        P.pon(t, clap(), 0.6 if i % 3 == 0 else 0.32); P.pon(t, cascabel(0.05))
    P.pon(no - 0.1, bajo(28, 0.5, 300), 1.4); P.pon(no - 0.1, tom(70), 0.8)
    for j, t in enumerate(tips):                                      # 5, 50, 100: cada vez más arriba
        r0 = 52 + 2 * j; P.pon(t, kick(1.0)); P.pon(t, rasgueo([r0, r0 + 7, r0 + 12, r0 + 16, r0 + 19], 0.55)); P.pon(t + 0.12, tom(120 + 25 * j), 0.6)
    P.pon(mil, kick(1.5)); P.pon(mil, clap(), 0.9); n = int(0.9 * SR); P.pon(mil, 0.25 * hp(rng.standard_normal(n), 3000) * env(n, 0.002, 0.3))
    P.pon(mil, rasgueo([57, 61, 64, 69, 73], 0.6)); P.pon(mil + 0.22, boing(0.5, 0.4))
    prog = [[57, 64, 69, 73], [50, 57, 62, 66], [52, 59, 64, 68], [57, 64, 69, 73]]   # La - Re - Mi - La
    mel = [76, 78, 80, 81, 80, 78, 76, 73, 74, 76, 78, 76, 73, 71, 69, 71]
    for i, t in enumerate(np.arange(hoy - 0.05, D, 0.125)):           # rumba navideña
        ch = prog[(i // 8) % 4]
        if i % 8 in (0, 3, 6): P.pon(t, kick(0.85))
        if i % 4 == 2: P.pon(t, clap(), 0.7)
        if i % 2 == 0: P.pon(t, guitarra(ch[1 + (i // 2) % 3], 0.14, 0.15))
        P.pon(t, cascabel(0.07 if i % 2 else 0.1))
        if i % 2 == 0 and t > hoy + 0.4: P.pon(t, campana(mel[(i // 2) % 16], 0.4, 0.06))
    P.pon(tap - 0.5, riser(0.5, 0.25)); P.pon(tap, kick(1.3)); P.pon(tap, rasgueo([57, 64, 69, 73, 76], 0.7)); P.pon(tap, pad([57, 61, 64, 69], D - tap, 2800, 0.02), 1.0)
    P.pon(final, kick(1.3)); P.pon(final, clap(), 0.9)
    for k, dm in enumerate([0, 4, 7, 12]): P.pon(final + k * 0.08, campana(81 + dm, 0.6, 0.08))
    return P.x
def trombon(m, d, g=0.12):  # trombón triste «wah»: diente de sierra con vibrato que se apaga
    n = int(d * SR); t = np.arange(n) / SR; ph = np.cumsum(nota(m) * (1 + 0.012 * np.sin(2 * np.pi * 5 * t)) * (1 - 0.02 * t / d)) / SR; x = 2 * (ph % 1) - 1; return g * lp(x * env(n, 0.03, 99, 1, 0.08), 1400)
def tic(f=2600, g=0.18): n = int(0.03 * SR); return g * hp(rng.standard_normal(n), f) * env(n, 0.0005, 0.008)
def papanoel(cues):  # «Papá Noel en cada bar»: cascabeles suaves → polka de bar → tic-tac que se acelera con las cuentas → golpe en «¡TRES AÑOS!» → caja de música triste → chispazo en el toque → polka navideña a tope hasta el bucle
    c = cues; D = c['fin'] + 0.5; P = Pista(D)
    prog = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]          # Do - Fa - Sol - Do
    mel = [76, 79, 81, 79, 76, 72, 74, 76, 77, 81, 79, 77, 76, 74, 72, 67]
    for i, t in enumerate(np.arange(0, c['bar'] - 0.05, 0.18)):              # gancho: muy suave, solo cascabeles y campanitas
        v = 0.3 + 0.45 * min(1, t / 3)
        P.pon(t, cascabel(0.05), v)
        if i % 2 == 0: P.pon(t, campana([72, 76, 79, 84, 79, 76][(i // 2) % 6], 0.5, 0.045), v)
    P.pon(0, pad([60, 64, 67, 72], c['bar'] + 0.2, 1400, 0.8), 0.7)
    def polka(t0, t1, paso, v=1.0, melodia=True):
        for i, t in enumerate(np.arange(t0, t1 - 0.02, paso)):
            ch = prog[(i // 8) % 4]
            if i % 2 == 0: P.pon(t, bajo(ch[0] - 24, paso * 0.9, 500), 0.9 * v); P.pon(t, kick(0.55), v)
            else:
                for m in ch: P.pon(t, pluck(m, paso * 0.8, 2600), 0.55 * v)
            P.pon(t, cascabel(0.07 if i % 2 else 0.1), v)
            if melodia and i % 2 == 0: P.pon(t, campana(mel[(i // 2) % 16], 0.35, 0.05), v)
    polka(c['bar'], c['n2'] - 0.05, 0.17, 0.8)                                 # el bar: polka alegre
    P.pon(c['voy'], bajo(43, 0.35, 400), 0.9); P.pon(c['voy'], tom(90), 0.5)   # «¡Ahora voy!»: el camarero pasa de largo
    for a, b, paso in [(c['n2'], c['n3'], 0.25), (c['n3'], c['n4'], 0.18), (c['n4'], c['tres'], 0.11)]:   # tic-tac que se acelera
        for i, t in enumerate(np.arange(a, b - 0.02, paso)):
            P.pon(t, tic(2600 if i % 2 else 1800)); P.pon(t, cascabel(0.04), 0.6)
            if i % 2 == 0: P.pon(t, bajo(36 + (2 if a >= c['n3'] else 0) + (3 if a >= c['n4'] else 0), paso * 1.6, 380), 0.8)
    P.pon(c['tres'] - 0.8, riser(0.8, 0.32))
    P.pon(c['tres'], kick(1.6)); P.pon(c['tres'], clap(), 0.9); n = int(1.0 * SR); P.pon(c['tres'], 0.3 * hp(rng.standard_normal(n), 3500) * env(n, 0.002, 0.35))
    for k, m in enumerate([60, 64, 67, 72, 76]): P.pon(c['tres'] + k * 0.03, campana(m + 12, 0.9, 0.09))
    P.pon(c['tres'] + 0.1, pad([48, 55, 60], 0.9, 900, 0.01), 1.2)
    for k, m in enumerate([67, 66, 65, 64]): P.pon(c['n5'] + 0.05 + k * 0.42, trombon(m, 0.5 if k < 3 else 0.9, 0.1))   # el regalo que no llega
    for i, t in enumerate(np.arange(c['n5'], c['tap'] - 0.1, 0.36)): P.pon(t, campana([72, 71, 69, 67, 65, 64, 62][i % 7] - 12, 0.7, 0.035))
    P.pon(c['tap'] - 0.45, riser(0.45, 0.25)); P.pon(c['tap'], kick(1.2))
    for k, m in enumerate([72, 76, 79, 84, 88]): P.pon(c['tap'] + 0.06 + k * 0.05, campana(m, 0.7, 0.08))
    polka(c['tap'] + 0.3, D, 0.15, 1.0)                                       # polka navideña a tope
    P.pon(c['jo'], pad([60, 64, 67, 72], D - c['jo'], 2600, 0.05), 0.9)
    P.pon(c['despega'], kick(1.4)); P.pon(c['despega'], clap(), 0.8)
    for k, dm in enumerate([0, 4, 7, 12]): P.pon(c['despega'] + k * 0.07, campana(84 + dm, 0.6, 0.07))
    return P.x
def salud(cues):  # «Este premio sí te toca»: bombo de sorteo suave → groove de bar → tic-tac de espera que sube → golpe en «un día entero» → trombón triste → chispazo en el toque → fanfarria navideña hasta el bucle
    c = cues; D = c['fin'] + 0.5; P = Pista(D)
    prog = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]          # La m - Fa - Sol - Mi m
    for i, t in enumerate(np.arange(0, c['salud2'] - 0.05, 0.24)):          # gancho: bolitas del bombo, muy suave
        v = 0.25 + 0.35 * min(1, t / 2.5)
        P.pon(t, campana([81, 76, 79, 84, 76, 72][i % 6], 0.45, 0.04), v)
        if i % 4 == 0: P.pon(t, cascabel(0.04), v)
    P.pon(0, pad([57, 60, 64, 69], c['salud2'] + 0.2, 1200, 0.8), 0.6)
    P.pon(c['salud2'] - 0.05, tom(120), 0.6); P.pon(c['salud2'], pluck(70, 0.25, 2000), 0.5)
    def groove(t0, t1, paso, v=1.0, base=0):
        for i, t in enumerate(np.arange(t0, t1 - 0.02, paso)):
            ch = prog[(i // 8) % 4]
            if i % 4 == 0: P.pon(t, kick(0.7), v)
            if i % 4 == 2: P.pon(t, clap(), 0.45 * v)
            if i % 2 == 0: P.pon(t, bajo(ch[0] - 24 + base, paso * 1.8, 450), 0.8 * v)
            else:
                for m in ch: P.pon(t, pluck(m + base, paso * 0.7, 2200), 0.4 * v)
            P.pon(t, tic(5200 if i % 2 else 4200), 0.25 * v)
    groove(c['en'] - 0.05, c['tres'] - 0.05, 0.2, 0.8)                     # el bar: groove tranquilo con la mano arriba
    for k, (a, b) in enumerate([(c['tres'], c['tres'] + (c['mas'] - c['tres']) / 3), (c['tres'] + (c['mas'] - c['tres']) / 3, c['tres'] + 2 * (c['mas'] - c['tres']) / 3), (c['tres'] + 2 * (c['mas'] - c['tres']) / 3, c['mas'])]):
        for i, t in enumerate(np.arange(a, b - 0.02, [0.2, 0.15, 0.1][k])):   # lunes, miércoles, viernes: el tic-tac se acelera
            P.pon(t, tic(2600 if i % 2 else 1800)); 
            if i % 2 == 0: P.pon(t, bajo(33 + 2 * k, 0.3, 380), 0.8)
    P.pon(c['mas'] - 0.7, riser(0.7, 0.3))
    P.pon(c['mas'], kick(1.6)); P.pon(c['mas'], clap(), 0.9); n = int(1.0 * SR); P.pon(c['mas'], 0.3 * hp(rng.standard_normal(n), 3500) * env(n, 0.002, 0.35))
    P.pon(c['mas'] + 0.05, pad([45, 52, 57], c['lo2'] - c['mas'], 900, 0.01), 1.1)
    for i, t in enumerate(np.arange(c['mas'], c['lo2'] - 0.05, 0.12)): P.pon(t, tic(3000 + 300 * (i % 4)), 0.5)   # el día pasando a toda prisa
    for k, m in enumerate([64, 63, 62, 61]): P.pon(c['lo2'] + 0.05 + k * 0.3, trombon(m, 0.32 if k < 3 else 0.7, 0.1))   # díselo a tu brazo
    P.pon(c['pide'] - 0.4, riser(0.4, 0.22))
    groove(c['pide'], c['ese'] - 0.05, 0.16, 0.75)
    for tt in (c['tap1'], c['tap2']):
        for k, m in enumerate([76, 81, 84]): P.pon(tt + 0.04 + k * 0.05, campana(m, 0.5, 0.07))
    P.pon(c['ese'] - 0.5, riser(0.5, 0.3)); P.pon(c['ese'], kick(1.6)); P.pon(c['ese'], clap(), 0.9)
    for k, m in enumerate([69, 73, 76, 81, 85, 88]): P.pon(c['ese'] + k * 0.04, campana(m, 0.9, 0.09))     # ¡premio!
    groove(c['ese'] + 0.25, D, 0.14, 1.0, 3)                                 # sube de tono: fiesta
    for i, t in enumerate(np.arange(c['ese'] + 0.25, D, 0.14)): P.pon(t, cascabel(0.07 if i % 2 else 0.1))
    P.pon(c['salud4'], pad([60, 64, 67, 72], D - c['salud4'], 2600, 0.05), 0.9)
    return P.x
def paloma(cues):  # «En mi bar todo el mundo come… menos yo»: chasquidos y contrabajo → golpe por cada comensal → frenazo con la paloma → funk chulo → tic-tac → coro de ángeles → trombón. 128 BPM, 36 tiempos justos (bucle exacto)
    B = 60 / 128; D = 36 * B; P = Pista(D + 1.0)
    chasq = lambda g=0.35: (lambda n: g * hp(lp(rng.standard_normal(n), 5000), 1500) * env(n, 0.0008, 0.018))(int(0.09 * SR))
    contra = lambda m, d=0.4, g=0.5: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    marimba = lambda m, g=0.16: (lambda n: g * (sine(nota(m), n) + 0.35 * sine(nota(m) * 3.93, n) * env(n, 0.001, 0.03)) * env(n, 0.001, 0.16))(int(0.4 * SR))
    metal = lambda ms, d=0.22, g=0.1: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3200))(int(d * SR))
    LINEA = [(0, 45), (0.75, 45), (1.5, 48), (2, 50), (2.75, 51), (3.25, 52), (3.5, 48)]           # riff de bajo (4 tiempos)
    def riff(a, b, tr=0, v=1.0):
        k = a
        while k < b:
            for o, m in LINEA:
                if k + o < b: P.pon((k + o) * B, contra(m - 12 + tr), v)
            k += 4
    def bateria(a, b, v=1.0):
        for i in range(int((b - a) * 4)):
            t = (a + i / 4) * B
            if i % 4 == 0: P.pon(t, kick(0.9), v)
            if i % 8 == 4: P.pon(t, clap(), 0.9 * v)
            if i % 2 == 0: P.pon(t, hat(i % 4 == 2), 0.7 * v)
            elif i % 4 == 3: P.pon(t, hat(), 0.35 * v)
    def gancho(a, b, tr=0, v=1.0):                                                                 # melodía pegadiza de marimba
        M = [(0, 69), (0.5, 72), (1, 74), (1.25, 75), (1.5, 74), (2, 72), (2.5, 69), (3, 67), (3.5, 69)]
        k = a
        while k < b:
            for o, m in M:
                if k + o < b: P.pon((k + o) * B, marimba(m + tr), v)
            k += 4
    riff(0, 6, 0, 0.75); [P.pon((i + 0.0) * B, chasq(), 0.8) for i in (1, 3, 5)]; gancho(4.5, 6, 0, 0.5)     # entrada suave
    P.pon(4.7 * B, trombon(50, 0.5, 0.07)); P.pon(5 * B, riser(B, 0.25))
    for j, tr in enumerate((0, 1, 2)):                                                              # abuela, bebé, perro: sube medio tono cada vez
        a = 6 + 2 * j; bateria(a, a + 2, 1.0); riff(a, a + 2, tr); P.pon(a * B, metal([57 + tr, 60 + tr, 64 + tr, 69 + tr], 0.3, 0.13)); P.pon((a + 1) * B, metal([60 + tr, 64 + tr, 69 + tr], 0.16, 0.11)); P.pon((a + 1.5) * B, metal([62 + tr, 66 + tr, 71 + tr], 0.12, 0.09)); gancho(a, a + 2, tr + 12, 0.8)
    P.pon(12 * B, kick(1.3)); P.pon(12 * B, metal([48, 54, 60, 66], 1.6 * B, 0.12)); P.pon(12 * B, riser(2 * B, 0.4))
    for i in range(8): P.pon((12 + i / 4) * B, tom(90 + 14 * i), 0.5 + 0.06 * i)
    P.pon(15.5 * B, contra(33, 1.2, 0.7)); P.pon(15.5 * B, pad([45, 51], 0.9, 600, 0.02), 0.7); P.pon(17 * B, tom(80), 0.7)                                       # silencio incómodo y nota de duelo
    bateria(17.5, 23.5, 0.62); riff(17.5, 23.5, 0, 0.85); gancho(18.5, 23.5, 0, 0.55); [P.pon((18 + k) * B, metal([57, 60, 64], 0.1, 0.06)) for k in (0.5, 2.5, 4.5)]
    P.pon(18.45 * B, campana(88, 0.6, 0.1)); [P.pon((22 + k * 0.12) * B, campana(m, 0.6, 0.07)) for k, m in enumerate([76, 81, 85])]
    for i in range(8): P.pon((24 + i / 2) * B, tic(2700 if i % 2 else 1900, 0.3))                   # una hora: tic, tac
    for i in range(4): P.pon((24 + i) * B, contra(45 - i, 0.45, 0.5)); P.pon((24 + i) * B, marimba(57 - i, 0.1))
    P.pon(28 * B, riser(2 * B, 0.4)); bateria(28, 29.9, 0.6); [P.pon((28 + i / 4) * B, marimba(69 + i, 0.13)) for i in range(8)]
    P.pon(30 * B, kick(1.5)); P.pon(30 * B, clap(), 1.0); P.pon(30 * B, pad([57, 61, 64, 69, 73, 76, 81], 2.1 * B, 3500, 0.02), 1.7); [P.pon((30 + k * 0.09) * B, campana(m, 1.0, 0.1)) for k, m in enumerate([69, 73, 76, 81, 85, 88, 93])]   # ¡ángeles!
    [P.pon((32 + k * 0.09) * B, marimba(88 - 2 * k, 0.16)) for k in range(12)]; P.pon(32 * B, kick(1.2)); P.pon(32 * B, clap(), 0.8)                              # se la lleva: escala abajo
    P.pon(33.2 * B, contra(33, 0.6, 0.5))
    for k, m in enumerate([57, 56, 55]): P.pon((34 + 0.62 * k) * B, trombon(m, 0.27 if k < 2 else 0.55, 0.13))
    x = P.x[:int(D * SR)]; return x
def uva(cues):  # «Falta una uva» (Nochevieja): tic-tac en pizzicato → brillo → galope de persecución que sube de tono → ópera a cámara lenta → violín triste → chispa y arpegio → aleluya → redoble de cuenta atrás → pasodoble de fiesta → frenazo → swing de copas. 120 BPM: 1 tiempo = medio segundo, así cada segundo del reloj cae en el compás
    B = 0.5; D = 78.5; P = Pista(D + 1.5)
    piz = lambda m, g=0.2, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    contra = lambda m, d=0.35, g=0.42: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    metal = lambda ms, d=0.22, g=0.09: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3400))(int(d * SR))
    caja_ = lambda g=0.3: (lambda n: g * hp(lp(rng.standard_normal(n), 6500), 900) * env(n, 0.001, 0.05))(int(0.14 * SR))
    xilo = lambda m, g=0.13: (lambda n: g * (sine(nota(m), n) + 0.4 * sine(nota(m) * 3.0, n) * env(n, 0.001, 0.03)) * env(n, 0.001, 0.12))(int(0.3 * SR))
    # 0-9.8 s: el reloj manda. Pizzicato en la menor, cada compás con una nota más
    BAJO = [45, 45, 41, 41, 38, 38, 40, 40]
    for i in range(20):
        t = i * B; P.pon(t, tic(2700 if i % 2 else 1900, 0.2)); P.pon(t, contra(BAJO[(i // 2) % 8] - 0, 0.3, 0.3 + 0.006 * i))
        for k, m in enumerate((0, 12, 7) if i < 8 else (0, 12, 7, 15)): P.pon(t + (k + 1) * B / 4, piz(BAJO[(i // 2) % 8] + 12 + m, 0.1 + 0.002 * i))
    P.pon(3.25, kick(0.8)); P.pon(5.6, metal([50, 53, 56], 0.8, 0.05)); P.pon(6.95, metal([44, 50, 56], 0.9, 0.06))
    [P.pon(8.0 + k * 0.07, campana(m, 1.0, 0.06)) for k, m in enumerate([76, 79, 83, 88, 91, 95])]                                      # la uva brilla
    P.pon(9.8, cuerdas(76, 2.2, 0.05)); P.pon(9.8, cuerdas(77, 2.2, 0.035)); P.pon(10.6, riser(1.0, 0.25)); P.pon(11.62, kick(1.3)); P.pon(11.62, clap(), 1.0)
    # 12.5-18.7 y 20.75-24.5: galope
    MEL = [69, 71, 72, 74, 76, 0, 76, 77, 76, 74, 72, 0, 71, 72, 74, 71]
    def galope(a, b, tr=0, v=1.0):
        n = int(round((b - a) / (B / 4)))
        for i in range(n):
            t = a + i * B / 4; c = (i // 16) % 4; r = [45, 45, 40, 45][c] + tr
            if i % 4 == 0: P.pon(t, contra(r if i % 8 == 0 else r + 7, 0.2, 0.42), v); P.pon(t, kick(0.75), v)
            if i % 4 == 2: P.pon(t, metal([r + 12, r + 15, r + 19], 0.1, 0.055), v); P.pon(t, caja_(0.3), v)
            if i % 4 == 3: P.pon(t, caja_(0.14), v)
            if i % 2 == 0: P.pon(t, hat(), 0.5 * v)
            m = MEL[i % 16]
            if m: P.pon(t, xilo(m + tr + 12, 0.11), v); P.pon(t, piz(m + tr, 0.09), v)
    galope(12.5, 15.5, 0); galope(15.5, 17.0, 2); galope(17.0, 18.75, 3); P.pon(18.75, kick(1.2)); P.pon(18.75, metal([48, 54, 60, 66], 0.35, 0.1))
    P.pon(18.9, cuerdas(81, 1.8, 0.035)); P.pon(18.9, cuerdas(82, 1.8, 0.025)); [P.pon(19 + k * B, tic(2300, 0.14)) for k in range(4)]     # nadie respira
    galope(20.75, 22.75, 5, 0.95); P.pon(22.75, kick(1.1))
    for i in range(8): P.pon(22.9 + i * 0.22, contra(33 + i, 0.2, 0.34 + 0.03 * i)); P.pon(22.9 + i * 0.22, cuerdas(57 + i, 0.2, 0.04))      # el bebé abre la boca
    P.pon(24.62, metal([45, 51, 57, 63, 69], 1.1, 0.11)); P.pon(24.62, kick(1.4)); P.pon(24.62, tom(70), 1.0)
    for k, m in enumerate([52, 48, 52, 48]): P.pon(26.0 + k * 0.42, piz(m, 0.16))                                                        # mastica
    # 27.9-33 s: ópera a cámara lenta
    for t, ac, m in ((27.95, [45, 57, 60, 64, 69], 81), (29.2, [41, 53, 57, 60, 65], 84), (30.45, [38, 50, 53, 57, 62], 86), (31.7, [40, 52, 56, 59, 64], 88)):
        P.pon(t, pad(ac, 1.35, 2200, 0.08), 1.25); P.pon(t, cuerdas(m, 1.25, 0.07)); P.pon(t, cuerdas(m - 12, 1.25, 0.05)); P.pon(t, tom(62), 1.1); P.pon(t, kick(0.9))
    P.pon(31.7, riser(1.2, 0.35)); P.pon(32.95, kick(0.8))
    # 36.5-42 s: violín triste con contrabajo suelto
    for t, m, d in ((36.6, 69, 0.95), (37.5, 72, 0.5), (38.0, 71, 0.95), (39.0, 67, 0.5), (39.5, 64, 1.5)): P.pon(t, cuerdas(m, d, 0.055, 2000))
    for t, m in ((36.6, 45), (38.0, 40), (39.5, 40)): P.pon(t, pad([m, m + 12, m + 15, m + 19], 1.5, 700, 0.15), 0.8)
    # 41.4 s: toque en la tarjeta → todo se aclara
    [P.pon(41.5 + k * 0.06, campana(m, 1.2, 0.09)) for k, m in enumerate([72, 76, 79, 84, 88, 91])]; P.pon(41.5, kick(0.8))
    for i in range(int((47.0 - 42.0) / 0.25)):
        t = 42.0 + i * 0.25; ac = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79]][(i // 8) % 3]; P.pon(t, piz(ac[i % 4], 0.11));
        if i % 2 == 0: P.pon(t, hat(), 0.45)
        if i % 4 == 0: P.pon(t, contra(ac[0] - 24, 0.3, 0.36)); P.pon(t, kick(0.55))
        if i % 4 == 2: P.pon(t, caja_(0.15))
    P.pon(46.3, riser(0.7, 0.3)); P.pon(47.0, kick(1.4)); P.pon(47.0, clap(), 1.0); P.pon(47.0, pad([48, 60, 64, 67, 72, 76, 79, 84], 2.0, 3600, 0.02), 1.7); [P.pon(47.0 + k * 0.07, campana(m, 1.2, 0.08)) for k, m in enumerate([72, 76, 79, 84, 88, 91, 96])]
    for i in range(int((54.0 - 49.0) / 0.25)):                                                                                              # discusión: polka cómica
        t = 49.0 + i * 0.25
        if i % 2 == 0: P.pon(t, contra([48, 43][(i // 2) % 2], 0.2, 0.36)); P.pon(t, kick(0.45))
        else: P.pon(t, metal([60, 64, 67], 0.09, 0.045)); P.pon(t, caja_(0.14))
    # 54-60 s: cuenta atrás; el redoble crece y sube medio tono por segundo
    for i in range(12): P.pon(54 + i * B, tic(2700 if i % 2 else 1900, 0.3)); P.pon(54 + i * B, contra(43 + i // 2, 0.3, 0.4))
    for i in range(96): P.pon(54 + i / 16, caja_(0.05 + 0.0026 * i))
    for i in range(6): P.pon(54 + i, cuerdas(67 + i, 1.0, 0.03 + 0.007 * i)); P.pon(54 + i, cuerdas(71 + i, 1.0, 0.02 + 0.007 * i))
    [P.pon(57 + i, metal([55 + i, 59 + i, 62 + i, 67 + i], 0.3, 0.1)) for i in range(3)]; [P.pon(57 + i, kick(1.3)) for i in range(3)]; P.pon(58.8, riser(1.2, 0.5))
    # 60-66.4 s: pasodoble de fiesta (cada campanada cae en el tiempo)
    TEMA = [(0, 76), (0.5, 76), (0.75, 77), (1, 79), (1.5, 77), (2, 76), (2.5, 74), (3, 72), (3.5, 74), (4, 76), (4.5, 72), (5, 69), (5.5, 71), (6, 72), (6.5, 74), (7, 76), (7.5, 79)]
    for c in range(2):
        for o, m in TEMA:
            t = 60 + (c * 8 + o) * B
            if t < 66.35: P.pon(t, metal([m, m - 3 if m % 12 in (4, 11) else m - 4], 0.2, 0.085)); P.pon(t, xilo(m + 12, 0.07))
    for i in range(25):
        t = 60 + i * B / 2
        if i % 2 == 0: P.pon(t, contra([48, 43, 45, 43][(i // 2) % 4], 0.2, 0.44)); P.pon(t, kick(0.8))
        else: P.pon(t, metal([60, 64, 67], 0.1, 0.06)); P.pon(t, caja_(0.28))
        P.pon(t, hat(i % 4 == 3), 0.6); P.pon(t, cascabel(0.05))
    # 66.4 s: frenazo y vergüenza ajena
    P.pon(68.75, trombon(50, 0.35, 0.09)); P.pon(69.15, trombon(49, 0.35, 0.09)); P.pon(69.55, trombon(48, 0.9, 0.1))
    P.pon(70.8, cuerdas(76, 2.6, 0.035)); P.pon(70.8, pad([52, 59, 64, 68], 2.6, 900, 0.6), 0.7); P.pon(72.4, riser(1.0, 0.22))
    # 73.5-78.5 s: swing de copas para ella sola
    ANDA = [48, 52, 55, 57, 53, 57, 55, 43, 48, 48]
    for i in range(10):
        t = 73.5 + i * B; P.pon(t, contra(ANDA[i] - 12 + 12 * (ANDA[i] < 44), 0.42, 0.46)); P.pon(t, hat(), 0.5); P.pon(t + 0.33, hat(), 0.32)
        if i % 2: P.pon(t, caja_(0.13))
    for t, ac in ((73.5, [64, 67, 71, 74]), (74.33, [64, 67, 71, 74]), (75.5, [65, 69, 72, 76]), (76.33, [65, 69, 71, 74]), (77.5, [64, 67, 72, 76])): P.pon(t, metal(ac, 0.16, 0.045))
    for k, m in enumerate([79, 81, 84]): P.pon(77.83 + k * 0.11, xilo(m, 0.12))
    return P.x[:int(D * SR)]
def salva1(cues):  # «Salva el bar» 1: piano triste → campanilla → rumba alegre → galope → bajón → celesta de esperanza → swing → duelo A/B → piano tierno que enlaza con el principio
    D = 64.5; P = Pista(D + 1.5)
    def piano(m, d=1.6, g=0.16):
        n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.003, d * 0.45 / (0.6 + 0.4 * k), 0, 0.08) for k, a in ((1, 1), (2, 0.45), (3, 0.22), (4, 0.12), (5, 0.06))), 2600)
    contra = lambda m, d=0.35, g=0.42: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    piz = lambda m, g=0.13, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    metal = lambda ms, d=0.2, g=0.08: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3200))(int(d * SR))
    guit = lambda m, g=0.12, d=0.5: (lambda n: g * lp((saw(nota(m), n) * 0.6 + sq(nota(m), n) * 0.25) * env(n, 0.002, 0.14), 3400))(int(d * SR))
    caja_ = lambda g=0.3: (lambda n: g * hp(lp(rng.standard_normal(n), 6500), 900) * env(n, 0.001, 0.05))(int(0.14 * SR))
    palma = lambda g=0.35: (lambda n: g * hp(lp(rng.standard_normal(n), 5200), 1300) * env(n, 0.001, 0.025))(int(0.09 * SR))
    # 0-14.3 s: piano solo, suave desde el principio
    AC = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]; MEL = [76, 0, 74, 72, 0, 69, 72, 0, 76, 0, 79, 77, 76, 0, 74, 71]
    for i in range(16):
        t = i * 0.9; b, ac = AC[(i // 2) % 4]
        if t > 13.9: break
        if i % 2 == 0: P.pon(t, piano(b, 2.2, 0.13)); P.pon(t, pad([m for m in ac], 1.9, 700, 0.5), 0.35)
        for k, m in enumerate(ac): P.pon(t + 0.3 * k * 0.98, piano(m, 1.3, 0.055 + 0.0015 * i))
        if MEL[i]: P.pon(t + 0.02, piano(MEL[i], 1.8, 0.11))
    for t, m, d in ((7.4, 69, 3.2), (10.7, 72, 1.8), (12.4, 71, 1.7)): P.pon(t, cuerdas(m, d, 0.03, 1700))
    # 14.4-19 s: suena la puerta y se enciende la esperanza
    P.pon(14.5, cuerdas(71, 2.4, 0.03)); P.pon(14.5, cuerdas(76, 2.4, 0.025)); P.pon(16.0, riser(1.0, 0.16)); P.pon(17.05, kick(0.9)); P.pon(17.05, pad([48, 60, 64, 67, 72], 1.9, 2600, 0.05), 1.0)
    [P.pon(17.05 + k * 0.08, campana(m, 1.1, 0.05)) for k, m in enumerate([72, 76, 79, 84])]; [P.pon(18.0 + k * 0.25, palma(0.2 + 0.05 * k)) for k in range(4)]
    # 19-25.1 s: rumba de bar lleno
    B = 60 / 118; R = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]; TEMA = [79, 0, 79, 81, 79, 76, 0, 72, 74, 0, 76, 74, 71, 0, 67, 0]
    def rumba(a, b, tr=0, v=1.0):
        for i in range(int((b - a) / (B / 2))):
            t = a + i * B / 2; r, ac = R[(i // 8) % 4]
            if i % 8 in (0, 3, 6): P.pon(t, contra(r - 12 * (r > 44) + tr, 0.28, 0.42), v); P.pon(t, kick(0.7), v)
            for k, m in enumerate(ac if i % 2 == 0 else reversed(ac)): P.pon(t + k * 0.012, guit(m + tr, 0.045 if i % 4 else 0.065, 0.3), v)
            P.pon(t, palma(0.34 if i % 4 == 2 else 0.12), v); P.pon(t + B / 4, palma(0.1), v); m = TEMA[i % 16]
            if m: P.pon(t, metal([m + tr, m + tr - 12], 0.2, 0.05), v)
    rumba(19.0, 25.1)
    # 25.1-28.9 s: galope con la bandeja
    n = int(3.75 / 0.125); G = [69, 71, 72, 74, 76, 0, 76, 77, 76, 74, 72, 0, 71, 72, 74, 71]
    for i in range(n):
        t = 25.1 + i * 0.125; tr = i // 10
        if i % 4 == 0: P.pon(t, contra(45 + tr if i % 8 == 0 else 52 + tr - 12, 0.2, 0.42)); P.pon(t, kick(0.75))
        if i % 4 == 2: P.pon(t, metal([57 + tr, 60 + tr, 64 + tr], 0.1, 0.05)); P.pon(t, caja_(0.26))
        P.pon(t, hat(), 0.4)
        if G[i % 16]: P.pon(t, piz(G[i % 16] + tr + 12, 0.1))
    # 28.9-33.4 s: se van; todo se desinfla
    for t, m in ((28.95, 53), (29.5, 52), (30.1, 50), (30.7, 48)): P.pon(t, trombon(m, 0.5, 0.075))
    for t, m, d in ((31.4, 69, 1.0), (32.3, 67, 0.6), (32.8, 64, 1.0)): P.pon(t, cuerdas(m, d, 0.05, 1900))
    P.pon(31.4, pad([45, 57, 60, 64], 2.1, 650, 0.2), 0.7); P.pon(31.45, piano(45, 2.0, 0.13))
    # 33.4-36.4 s: celesta (la nieta)
    for k, m in enumerate([72, 76, 79, 76, 77, 81, 84, 81, 79, 83, 86, 88]): P.pon(33.5 + k * 0.245, campana(m, 0.9, 0.05)); (k % 4 == 0) and P.pon(33.5 + k * 0.245, piano([48, 53, 43][k // 4], 1.2, 0.12))
    # 36.45-47.25 s: pizzicato ligero y swing
    P.pon(36.45, kick(0.6)); [P.pon(37.6 + k * 0.05, campana(m, 1.1, 0.07)) for k, m in enumerate([76, 79, 84, 88])]
    def ligero(a, b, v=1.0):
        for i in range(int((b - a) / 0.25)):
            t = a + i * 0.25; ac = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 76]][(i // 8) % 4]; P.pon(t, piz(ac[i % 4] + 0, 0.12), v); P.pon(t, hat(), 0.4 * v)
            if i % 4 == 0: P.pon(t, contra(ac[0] - 24, 0.3, 0.38), v); P.pon(t, kick(0.55), v)
            if i % 4 == 2: P.pon(t, palma(0.24), v); P.pon(t, guit(ac[2], 0.06), v)
    ligero(36.7, 40.3); [P.pon(40.45 + k * 0.06, campana(m, 1.2, 0.08)) for k, m in enumerate([72, 76, 79, 84, 88, 91])]; P.pon(40.45, kick(1.0)); rumba(40.7, 45.3, 0, 0.9); ligero(45.4, 47.2)
    # 47.25-50.4 s: ¿a quién?
    for i in range(12): P.pon(47.3 + i * 0.25, piz([45, 57, 52, 57, 44, 56, 52, 56, 43, 55, 52, 55][i], 0.13)); P.pon(47.3 + i * 0.25, tic(2400 if i % 2 else 1800, 0.12))
    P.pon(49.5, riser(0.9, 0.22))
    # 50.4-56.45 s: duelo (tango cómico) · 56.45-59 s: redoble
    for i in range(24):
        t = 50.4 + i * 0.25; r = [45, 45, 40, 40][(i // 4) % 4] + (2 if t > 53.3 else 0)
        if i % 2 == 0: P.pon(t, contra(r, 0.2, 0.4)); P.pon(t, kick(0.6))
        if i % 8 in (3, 6): P.pon(t, metal([r + 12, r + 15, r + 19], 0.12, 0.07)); P.pon(t, caja_(0.22))
        m = [81, 80, 81, 84, 83, 81, 80, 76][i % 8]; P.pon(t, piz(m + (2 if t > 53.3 else 0), 0.08))
    for i in range(40): P.pon(56.45 + i * 0.0625, caja_(0.04 + 0.004 * i))
    for i in range(5): P.pon(56.45 + i * 0.5, tic(2600 if i % 2 else 1900, 0.25)); P.pon(56.45 + i * 0.5, contra(43 + i, 0.3, 0.34))
    P.pon(58.95, kick(1.1)); P.pon(58.95, pad([45, 57, 64, 69], 1.4, 1500, 0.02), 0.8)
    # 59-64.5 s: piano tierno en mayor que acaba pidiendo volver al principio
    for i, (b, ac, m) in enumerate(((48, [60, 64, 67], 76), (41, [57, 60, 65], 77), (48, [55, 60, 64], 79), (43, [55, 59, 62], 74), (45, [57, 60, 64], 72), (40, [56, 59, 64], 71))):
        t = 59.15 + i * 0.9; P.pon(t, piano(b, 1.9, 0.13)); P.pon(t, piano(m, 1.6, 0.11)); [P.pon(t + 0.3 * k, piano(x, 1.2, 0.055)) for k, x in enumerate(ac)]
    P.pon(59.1, pad([60, 64, 67, 72], 3.6, 900, 0.8), 0.6)
    return P.x[:int(D * SR)]
def abuelo(cues):  # «Nos hemos dejado al abuelo»: golpe y nervios en el coche → violín de pena → rumba de Nochevieja → galope → violín → silencio → pizzicato pícaro → redoble → fiesta → nana que se para de golpe
    D = 42.4; P = Pista(D + 1.5); B = 60 / 129
    def piano(m, d=1.6, g=0.16):
        n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.003, d * 0.45 / (0.6 + 0.4 * k), 0, 0.08) for k, a in ((1, 1), (2, 0.45), (3, 0.22), (4, 0.12))), 2600)
    contra = lambda m, d=0.35, g=0.42: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    piz = lambda m, g=0.13, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    metal = lambda ms, d=0.2, g=0.08: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3200))(int(d * SR))
    guit = lambda m, g=0.12, d=0.5: (lambda n: g * lp((saw(nota(m), n) * 0.6 + sq(nota(m), n) * 0.25) * env(n, 0.002, 0.14), 3400))(int(d * SR))
    caja_ = lambda g=0.3: (lambda n: g * hp(lp(rng.standard_normal(n), 6500), 900) * env(n, 0.001, 0.05))(int(0.14 * SR))
    palma = lambda g=0.35: (lambda n: g * hp(lp(rng.standard_normal(n), 5200), 1300) * env(n, 0.001, 0.025))(int(0.09 * SR))
    # 0-7.8 s: susto, discusión y la niña que ya lo había dicho
    P.pon(0.0, metal([57, 60, 63, 66], 0.5, 0.05)); P.pon(0.0, kick(0.7))
    for i in range(int(2.0 / 0.125)): P.pon(0.1 + i * 0.125, piz(57 + i % 2 + (i // 4), 0.05 + 0.002 * i)); (i % 4 == 0) and P.pon(0.1 + i * 0.125, contra(45, 0.2, 0.3))
    for i, m in enumerate([69, 68, 69, 72, 71, 68, 64, 63, 64, 68, 71, 74, 72, 71, 69, 68, 69, 64]): P.pon(2.1 + i * 0.125, piz(m + 5 * (i > 8), 0.1)); (i % 3 == 0) and P.pon(2.1 + i * 0.125, contra(45 + 5 * (i > 8), 0.2, 0.36)); P.pon(2.1 + i * 0.125, tic(2200, 0.06))
    for t, m in ((4.45, 57), (4.95, 52), (5.45, 56), (5.95, 52), (6.45, 57)): P.pon(t, contra(m - 12, 0.3, 0.36)); P.pon(t, piz(m + 12, 0.09)); P.pon(t + 0.25, tic(1900, 0.1))
    for i in range(10): t = 6.62 + i * 0.116; P.pon(t, piz([69, 71, 72, 74, 76, 77, 79, 81, 83, 84][i], 0.12)); P.pon(t, caja_(0.12 + 0.012 * i)); (i % 2 == 0) and P.pon(t, kick(0.8))
    # 7.8-12.6 s: la película que se monta ella (violín y piano)
    for t, m, d in ((7.85, 76, 0.8), (8.6, 74, 0.5), (9.05, 72, 0.75), (9.75, 71, 0.6), (10.3, 77, 1.0), (11.25, 76, 0.45), (11.65, 72, 0.4), (12.0, 71, 0.6)): P.pon(t, cuerdas(m, d + 0.12, 0.06, 2600)); P.pon(t, cuerdas(m - 12, d + 0.12, 0.03, 1600))
    for t, b, ac in ((7.85, 45, [57, 60, 64]), (9.05, 41, [57, 60, 65]), (10.3, 38, [57, 62, 65]), (11.45, 40, [56, 59, 64])): P.pon(t, piano(b, 1.5, 0.13)); [P.pon(t + 0.28 * (k + 1), piano(x, 1.0, 0.055)) for k, x in enumerate(ac)]
    # rumba de Nochevieja a 129
    R = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]; TEMA = [79, 79, 0, 81, 79, 0, 76, 0, 74, 74, 0, 76, 74, 0, 71, 0, 72, 72, 0, 74, 76, 0, 79, 0, 81, 0, 79, 77, 76, 74, 72, 74]
    def rumba(a, b, tr=0, v=1.0, lleno=True, ini=0):
        for i in range(int(round((b - a) / (B / 2)))):
            t = a + i * B / 2; r, ac = R[((i + ini) // 8) % 4]
            if i % 8 in (0, 3, 6): P.pon(t, contra(r - 12 * (r > 44) + tr, 0.28, 0.42), v); P.pon(t, kick(0.75), v)
            for k, m in enumerate(ac if i % 2 == 0 else reversed(ac)): P.pon(t + k * 0.012, guit(m + tr, 0.045 if i % 4 else 0.065, 0.3), v)
            P.pon(t, palma(0.36 if i % 4 == 2 else 0.13), v); P.pon(t + B / 4, palma(0.1), v); m = TEMA[(i + ini) % 32]
            if m and lleno: P.pon(t, metal([m + tr, m + tr - 12, m + tr - 5], 0.2, 0.05), v)
            if lleno: P.pon(t, hat(i % 2 == 1), 0.45 * v)
    P.pon(12.6, kick(1.1)); P.pon(12.6, metal([60, 64, 67, 72, 76], 0.5, 0.05)); rumba(12.65, 16.35); rumba(16.37, 22.65, 0, 0.72, False, 16)
    [P.pon(20.3 + k * 0.05, campana(m, 1.1, 0.07)) for k, m in enumerate([76, 79, 84, 88])]; P.pon(21.75, campana(91, 0.8, 0.06)); P.pon(22.72, kick(1.0)); P.pon(22.72, metal([60, 64, 67, 72], 0.4, 0.06)); rumba(22.75, 23.85, 0, 0.85, True, 24)
    # 23.85-25.1 s: galope del coche
    for i in range(10): t = 23.87 + i * 0.12; P.pon(t, piz([69, 72, 76, 81, 80, 76, 71, 77, 83, 86][i], 0.12)); (i % 2 == 0) and (P.pon(t, contra(45 if i < 5 else 40, 0.18, 0.42)), P.pon(t, kick(0.85))); P.pon(t, caja_(0.2 if i % 2 else 0.08))
    rumba(25.1, 26.45, 2, 1.0, True, 0); P.pon(26.45, kick(1.0)); rumba(26.55, 28.5, 2, 0.26, True, 8)
    # 28.65 s: silencio · 30.3 s: violín tierno · 32.05 s: silencio
    for t, m, d in ((30.35, 72, 0.55), (30.85, 76, 0.6), (31.4, 74, 0.7)): P.pon(t, cuerdas(m, d + 0.1, 0.05, 2400)); P.pon(t, piano(m - 24, 1.0, 0.09))
    P.pon(32.95, contra(33, 0.5, 0.4))
    # 33.2-35 s: pizzicato pícaro · redoble y papel que corre · 37.25 s: campanadas y fiesta
    for i, m in enumerate([57, 0, 60, 61, 62, 0, 64, 0, 63, 62, 60, 0, 57, 56]): t = 33.25 + i * 0.125; m and (P.pon(t, piz(m + 12, 0.11)), P.pon(t, contra(m - 12, 0.16, 0.3))); (i % 2 == 0) and P.pon(t, tic(2400, 0.1))
    P.pon(35.02, kick(1.1)); P.pon(35.02, metal([57, 61, 64, 69], 0.35, 0.07))
    for i in range(34): P.pon(35.1 + i * 0.0625, caja_(0.04 + 0.0045 * i))
    for i, m in enumerate([60, 62, 64, 65, 67, 69, 71, 72, 74]): P.pon(35.15 + i * 0.232, piz(m, 0.11)); P.pon(35.15 + i * 0.232, contra(36 + i // 2, 0.2, 0.3))
    P.pon(37.25, kick(1.2)); P.pon(37.25, metal([60, 64, 67, 72, 79], 0.7, 0.055)); rumba(37.27, 38.9, 3, 1.05, True, 16); [P.pon(37.3 + k * 0.4, campana(75, 1.4, 0.09)) for k in range(4)]
    # 38.9 s: nana de vuelta a casa que se frena al echar cuentas
    for k, (b, ac, m) in enumerate(((48, [64, 67], 79), (43, [62, 67], 76), (41, [65, 69], 77), (43, [62, 65], 74))): t = 39.0 + k * 0.6; P.pon(t, piano(b, 1.0, 0.12)); P.pon(t, campana(m, 0.9, 0.05)); P.pon(t + 0.3, campana(m - 3 - k % 2, 0.7, 0.03)); [P.pon(t + 0.2 * (j + 1), piano(x, 0.8, 0.05)) for j, x in enumerate(ac)]
    P.pon(41.42, piano(48, 0.8, 0.1)); P.pon(41.62, piano(47, 0.8, 0.1)); P.pon(41.82, piano(46, 0.6, 0.1)); P.pon(41.7, riser(0.68, 0.3)); P.pon(41.95, cuerdas(81, 0.42, 0.05, 3500)); P.pon(41.95, cuerdas(80, 0.42, 0.05, 3500))
    return P.x[:int(D * SR)]
def ultima_uva(cues):  # «No te comas la última uva» 1: susto → motivo de misterio en cada mensaje → tango nervioso → espías con contrabajo → caja de música siniestra → charanga y redoble → todo se congela (tic-tac y cuerda tensa)
    D = 40.0; P = Pista(D + 1.5)
    def piano(m, d=1.6, g=0.16):
        n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.003, d * 0.45 / (0.6 + 0.4 * k), 0, 0.08) for k, a in ((1, 1), (2, 0.45), (3, 0.22), (4, 0.12))), 2600)
    contra = lambda m, d=0.35, g=0.42: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    piz = lambda m, g=0.13, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    metal = lambda ms, d=0.2, g=0.08: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3200))(int(d * SR))
    caja_ = lambda g=0.3: (lambda n: g * hp(lp(rng.standard_normal(n), 6500), 900) * env(n, 0.001, 0.05))(int(0.14 * SR))
    escob = lambda g=0.1: (lambda n: g * hp(lp(rng.standard_normal(n), 5000), 2500) * env(n, 0.02, 0.07))(int(0.16 * SR))
    def tremolo(m, a, b, g=0.03): n = int((b - a) * SR); t = np.arange(n) / SR; P.pon(a, cuerdas(m, b - a, g, 2600) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t)))
    def misterio_(t0, tr=0, n=5, v=1.0):   # el motivo de los mensajes: tres notas que suben y una que se tuerce
        for i, m in enumerate((57, 60, 64, 63, 68)[:n]): t = t0 + i * 0.42; P.pon(t, campana(m + 12 + tr, 1.3, 0.085), v); P.pon(t, piz(m + tr, 0.1), v); P.pon(t, kick(0.5 + 0.08 * i), v); P.pon(t + 0.21, tic(2100, 0.09), v)
        P.pon(t0, pad([45 + tr, 52 + tr, 60 + tr], n * 0.42, 620, 0.25), 0.8 * v)
    # 0-1.6 susto · 1.6-4.1 primer mensaje
    P.pon(0, metal([57, 60, 63, 68], 0.35, 0.035)); P.pon(0, kick(0.7)); [P.pon(0.15 + i * 0.115, piz(69 + (i % 3) + i // 3, 0.06 + 0.003 * i)) for i in range(12)]; [P.pon(0.15 + i * 0.46, contra(45, 0.25, 0.3)) for i in range(3)]
    misterio_(1.65, 0)
    # 4.1-8.35 bar: vals cojo de pizzicato, y la abuela con trombón
    for i, (b, a1, a2) in enumerate(((45, 60, 64), (40, 59, 62), (45, 60, 64), (41, 60, 65))): t = 4.12 + i * 0.56; P.pon(t, contra(b, 0.3, 0.36)); P.pon(t + 0.187, piz(a1, 0.09)); P.pon(t + 0.373, piz(a2, 0.09)); P.pon(t, piz((76, 74, 72, 77)[i], 0.1)); P.pon(t + 0.187, escob()); P.pon(t + 0.373, escob())
    for t, m, d in ((6.42, 57, 0.3), (6.8, 56, 0.3), (7.2, 55, 0.3), (7.6, 52, 0.6)): P.pon(t, trombon(m, d, 0.05))
    for i in range(4): P.pon(6.42 + i * 0.48, contra((45, 40, 43, 40)[i], 0.25, 0.3)); P.pon(6.66 + i * 0.48, escob())
    # 8.35-11.35 segundo mensaje, más agudo; Hugo asoma con un violín que resbala
    misterio_(8.5, 1, 4); tremolo(70, 10.1, 11.32, 0.035); tremolo(76, 10.5, 11.32, 0.03)
    n = int(1.1 * SR); t = np.arange(n) / SR; ph = np.cumsum(nota(64 + 8 * (t / 1.1) ** 2) * (1 + 0.012 * np.sin(2 * np.pi * 6.5 * t))) / SR; P.pon(10.2, 0.05 * np.sin(2 * np.pi * ph) * np.minimum(1, t / 0.2))
    # 11.35-14.05 tango nervioso
    for i in range(11):
        t = 11.42 + i * 0.235; r = (45, 45, 40, 40)[(i // 2) % 4]
        if i % 2 == 0: P.pon(t, contra(r, 0.18, 0.4)); P.pon(t, kick(0.5))
        if i % 4 == 3: P.pon(t, metal([57, 60, 64], 0.1, 0.045)); P.pon(t, caja_(0.18))
        P.pon(t, piz((76, 75, 76, 80, 81, 80, 77, 76, 72, 71, 69)[i], 0.09))
    # 14.05-18.6 espías: contrabajo que camina, escobillas y vibráfono
    L = (40, 43, 45, 46, 47, 46, 45, 43, 40, 43, 45, 46, 47, 50, 52)
    for i, m in enumerate(L): t = 14.1 + i * 0.3; P.pon(t, contra(m, 0.28, 0.44)); P.pon(t, escob(0.07 if i % 2 else 0.13)); (i % 4 == 2) and P.pon(t, campana((71, 74, 76, 70)[(i // 4) % 4], 1.0, 0.05)); (i % 2 == 1) and P.pon(t + 0.2, tic(3000, 0.07))
    P.pon(17.2, metal([52, 55, 58, 63], 0.18, 0.06)); P.pon(17.2, kick(0.8)); P.pon(18.55, metal([53, 56, 59, 64, 68], 0.5, 0.06)); P.pon(18.55, kick(1.0)); tremolo(80, 18.6, 19.42, 0.035); tremolo(81, 18.6, 19.42, 0.03)
    # 19.45-23.95 tercer mensaje con latido, y el «ay, madre»
    misterio_(19.55, 3, 5, 0.7); [P.pon(19.6 + i * 0.5 + d, kick(0.4)) for i in range(6) for d in (0, 0.16)]
    P.pon(22.5, kick(0.9)); [P.pon(22.55 + i * 0.27, cuerdas(m, 0.3, 0.05, 2400)) for i, m in enumerate((76, 75, 72, 68, 64))]; [P.pon(22.55 + i * 0.27, piano(m, 0.8, 0.1)) for i, m in enumerate((52, 51, 48, 44, 40))]
    # 23.95-27.85 la cajita: rebotes, silencio y polca de disimulo
    for t, m in ((24.47, 84), (24.71, 79), (24.86, 76)): P.pon(t, campana(m, 0.5, 0.07))
    P.pon(24.94, contra(33, 0.5, 0.42)); P.pon(24.94, kick(0.8)); tremolo(69, 25.0, 26.1, 0.028)
    for i in range(12): t = 26.25 + i * 0.135; P.pon(t, contra((45, 0, 40, 0)[i % 4], 0.12, 0.38)) if i % 2 == 0 and (45, 0, 40, 0)[i % 4] else P.pon(t, metal([57, 60, 64], 0.07, 0.032)); P.pon(t, piz((69, 71, 72, 76, 75, 76, 80, 81, 80, 76, 72, 71)[i], 0.085))
    # 27.85-31.4 caja de música siniestra; traga saliva
    for i, m in enumerate((81, 76, 77, 76, 72, 74, 75, 72, 69, 68, 69, 64)): t = 27.95 + i * 0.215; P.pon(t, campana(m, 1.0, 0.075 if i < 8 else 0.045)); (i % 3 == 0) and P.pon(t, piano((45, 41, 38, 40)[i // 3], 1.0, 0.11))
    P.pon(28.0, pad([45, 57, 60, 63], 2.5, 700, 0.6), 0.45); P.pon(30.6, contra(33, 0.6, 0.4)); tremolo(81, 30.6, 31.35, 0.022)
    # 31.4-33.5 ¡que empiezan!: charanga y redoble que se corta en seco
    P.pon(31.4, kick(1.1)); P.pon(31.4, metal([60, 64, 67, 72, 76], 0.4, 0.055))
    for i in range(16):
        t = 31.42 + i * 0.13; ac = ((60, 64, 67), (59, 62, 67), (60, 65, 69), (62, 66, 69))[i // 4]
        if i % 2 == 0: P.pon(t, contra((36, 43, 41, 38)[i // 4] + 12 * (i % 4 == 2) * 0, 0.12, 0.42)); P.pon(t, kick(0.8))
        else: P.pon(t, metal(ac, 0.08, 0.05))
        P.pon(t, metal([(79, 79, 81, 83, 84, 83, 81, 79, 81, 84, 86, 88, 86, 90, 93, 95)[i]], 0.11, 0.06)); P.pon(t, caja_(0.06 + 0.012 * i)); P.pon(t + 0.065, caja_(0.05 + 0.012 * i))
    # 33.5-40 congelado: una cuerda, el reloj y el corazón, cada vez más deprisa
    P.pon(33.5, kick(1.0)); tremolo(88, 33.55, 37.2, 0.014); P.pon(33.55, pad([33, 45, 52, 59], 6.4, 480, 0.8), 0.9)
    t = 33.7; k = 0
    while t < 39.75: P.pon(t, tic(2700 if k % 2 else 1900, 0.2 + 0.004 * k)); (k % 2 == 0) and P.pon(t, contra(33 + (t > 36.8) * 1, 0.22, 0.3)); t += 0.5 if t < 36.8 else 0.25 if t < 38.9 else 0.125; k += 1
    misterio_(34.4, 0, 4, 0.55); P.pon(36.85, metal([57, 60, 63, 68], 0.3, 0.04)); tremolo(84, 37.9, 39.95, 0.02); tremolo(85, 38.4, 39.95, 0.022); P.pon(38.2, riser(1.75, 0.32))
    return P.x[:int(D * SR)]
def ultima_uva2(cues):  # «No te comas la última uva» 2: puntillas con reloj parado → ¡dong! y galop de los platos, cada vez más rápido → frenazo y misterio → bolero de la abuela → cámara lenta → arpa y rebote → silencio incómodo → corazón y reloj hasta la pregunta
    D = 38.6; P = Pista(D + 1.5)
    contra = lambda m, d=0.35, g=0.42: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    piz = lambda m, g=0.13, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    metal = lambda ms, d=0.2, g=0.08: (lambda n: g * lp(sum(saw(nota(m), n) + saw(nota(m) * 1.006, n) for m in ms) * env(n, 0.008, d * 0.7, 0.2, 0.05), 3200))(int(d * SR))
    caja_ = lambda g=0.3: (lambda n: g * hp(lp(rng.standard_normal(n), 6500), 900) * env(n, 0.001, 0.05))(int(0.14 * SR))
    escob = lambda g=0.1: (lambda n: g * hp(lp(rng.standard_normal(n), 5000), 2500) * env(n, 0.02, 0.07))(int(0.16 * SR))
    def tremolo(m, a, b, g=0.03): n = int((b - a) * SR); t = np.arange(n) / SR; P.pon(a, cuerdas(m, b - a, g, 2600) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t)))
    # 0-3.95 de puntillas por el bar congelado
    P.pon(0, contra(33, 0.5, 0.4)); P.pon(0, kick(0.7)); tremolo(88, 0, 3.8, 0.012)
    for i, m in enumerate((69, 0, 72, 0, 75, 76, 0, 72, 69, 0, 68, 69, 0, 72, 71, 0, 76, 75)): t = 0.12 + i * 0.21; m and P.pon(t, piz(m, 0.1)); (i % 2 == 0) and P.pon(t, contra((45, 40)[(i // 2) % 2], 0.2, 0.32)); (i % 2 == 1) and P.pon(t, tic(2300, 0.1))
    P.pon(3.2, riser(0.72, 0.16))
    # 3.95-13.1 galop: arranca con todo y el duelo lo acelera
    def galop(t0, t1, b, tr=0, v=1.0):
        MEL = (76, 77, 78, 79, 0, 79, 81, 79, 76, 0, 72, 0, 74, 75, 76, 77, 0, 77, 79, 77, 74, 0, 71, 0); i = 0; t = t0
        while t < t1 - 0.03:
            k = i % 8; ac, r = (((60, 64, 67), 48), ((60, 64, 67), 43), ((59, 62, 67), 43), ((59, 65, 67), 38), ((60, 64, 67), 48))[(i // 4) % 5]
            if i % 2 == 0: P.pon(t, contra(r + tr, b * 1.5, 0.4), v); P.pon(t, kick(0.62), v)
            else: P.pon(t, metal([m + tr for m in ac], b * 0.6, 0.03), v); P.pon(t, caja_(0.13), v)
            m = MEL[i % 24]; m and P.pon(t, piz(m + tr, 0.1), v); m and P.pon(t, campana(m + 12 + tr, 0.35, 0.022), v); i += 1; t += b
    P.pon(3.95, kick(1.1)); P.pon(3.95, metal([60, 64, 67, 72, 76], 0.4, 0.05)); galop(4.0, 6.0, 0.16, 0, 0.9)
    # 6.0 se da cuenta: se para en seco; 7.55 vuelve
    P.pon(6.05, metal([57, 60, 63, 68], 0.4, 0.04)); P.pon(6.05, kick(0.8)); tremolo(80, 6.1, 7.4, 0.026); P.pon(7.1, contra(33, 0.4, 0.4)); galop(7.58, 8.98, 0.15, 0); galop(9.0, 11.0, 0.14, 2); galop(11.0, 12.6, 0.12, 4); [P.pon(12.6 + i * 0.045, piz(76 + i, 0.09)) for i in range(11)]
    # 13.1-17.3 el mensaje: el motivo de la parte 1
    P.pon(13.12, kick(0.9)); P.pon(13.12, metal([57, 60, 63, 68], 0.3, 0.035)); P.pon(13.2, pad([45, 52, 60], 2.4, 620, 0.25), 0.8)
    for i, m in enumerate((57, 60, 64, 63, 68)): t = 13.3 + i * 0.46; P.pon(t, campana(m + 12, 1.3, 0.075)); P.pon(t, piz(m, 0.09)); P.pon(t, kick(0.5)); P.pon(t + 0.23, tic(2100, 0.09))
    P.pon(15.8, metal([64, 68, 71, 76], 0.16, 0.055)); P.pon(15.8, caja_(0.3)); [P.pon(16.05 + i * 0.32, contra(m, 0.28, 0.4)) for i, m in enumerate((40, 43, 45, 46))]; tremolo(81, 16.0, 17.3, 0.022)
    # 17.35-19.95 la abuela: bolero cursi
    for i in range(6): t = 17.4 + i * 0.42; P.pon(t, contra((36, 43, 41, 43, 36, 43)[i], 0.4, 0.34)); P.pon(t + 0.21, escob(0.08)); [P.pon(t + 0.21, piz(m, 0.05)) for m in ((60, 64, 67), (60, 64, 69), (60, 65, 69), (59, 65, 67), (60, 64, 67), (59, 65, 67))[i]]
    for t, m, d in ((17.42, 76, 0.4), (17.84, 79, 0.6), (18.47, 77, 0.2), (18.68, 76, 0.4), (19.1, 74, 0.4), (19.5, 79, 0.45)): P.pon(t, cuerdas(m, d + 0.15, 0.045, 2800)); P.pon(t, trombon(m - 24, d, 0.03))
    # 19.95-23.65 cámara lenta: todo pesa
    P.pon(19.95, kick(1.1)); P.pon(19.95, pad([33, 40, 45, 51], 3.7, 420, 0.2), 1.1); [P.pon(20.05 + i * 0.6 + d, kick(0.75)) for i in range(6) for d in (0, 0.17)]
    for t, ms in ((21.25, [45, 51, 57, 60]), (22.45, [46, 52, 58, 61])): P.pon(t, metal(ms, 1.1, 0.05)); P.pon(t, kick(1.1))
    tremolo(75, 20.0, 21.25, 0.02); tremolo(81, 21.25, 23.6, 0.018)
    # 23.65-25.35 la uva sale volando: arpa que sube, nota en la tarjeta y baja
    P.pon(23.72, piz(88, 0.12)); [P.pon(23.76 + i * 0.05, campana(m, 0.6, 0.032)) for i, m in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91, 96, 100))]; [P.pon(24.86 + i * 0.055, campana(m, 0.7, 0.036)) for i, m in enumerate((96, 91, 88, 84, 79, 76, 72, 67, 64))]
    P.pon(25.6, contra(48, 0.4, 0.42)); P.pon(25.6, metal([60, 64, 67], 0.14, 0.05))
    # 25.9-30.4 sospecha: contrabajo solo y mucho hueco
    for t, m in ((26.1, 45), (26.6, 44), (27.1, 43), (27.6, 42), (28.1, 41), (28.6, 40)): P.pon(t, contra(m, 0.3, 0.4)); P.pon(t + 0.25, escob(0.07))
    P.pon(28.72, metal([53, 56, 59, 64], 0.25, 0.045)); tremolo(83, 28.8, 30.4, 0.02); [P.pon(29.0 + i * 0.35, tic(2500, 0.1)) for i in range(4)]
    # 30.5-38.6 silencio, corazón y reloj cada vez más deprisa; termina sin resolver
    P.pon(30.5, kick(0.9)); P.pon(30.5, pad([33, 45, 52, 59], 8.0, 460, 0.8), 0.8); tremolo(88, 30.6, 34.0, 0.012); t = 30.7; k = 0
    while t < 38.4: P.pon(t, tic(2700 if k % 2 else 1900, 0.17 + 0.004 * k)); (k % 2 == 0) and P.pon(t, contra(33 + (t > 35.6), 0.22, 0.3)); t += 0.5 if t < 35.6 else 0.25 if t < 37.3 else 0.125; k += 1
    for i, m in enumerate((57, 60, 64, 63)): P.pon(32.75 + i * 0.62, campana(m + 12, 1.4, 0.05))
    P.pon(35.72, metal([57, 60, 63, 68], 0.25, 0.04)); tremolo(84, 35.8, 38.5, 0.02); tremolo(85, 36.6, 38.5, 0.022); P.pon(36.9, riser(1.65, 0.3))
    return P.x[:int(D * SR)]
def noches2(cues):  # «7 noches» 2: piano suave desde el principio → se queda solo → casi silencio con el hombre del traje (zumbido grave y reloj) → piano con violín → caja de música en la barra → acorde cálido → última nota sin resolver
    D = 45.4; P = Pista(D + 1.5)
    def piano(m, d=1.8, g=0.16):
        n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.004, d * 0.45 / (0.6 + 0.4 * k), 0, 0.08) for k, a in ((1, 1), (2, 0.42), (3, 0.2), (4, 0.1))), 2300)
    def frase(t0, paso, bajos, acordes, mel, v=1.0, vm=0.12):   # arpegio lento con la melodía encima
        for i, (b, ac) in enumerate(zip(bajos, acordes)):
            t = t0 + i * paso * 4; P.pon(t, piano(b, 2.8, 0.13), v); P.pon(t, pad(ac, paso * 4, 650, 0.5), 0.3 * v)
            for k, m in enumerate(ac + [ac[1]]): P.pon(t + paso * k, piano(m, 1.5, 0.05), v)
        for i, m in enumerate(mel):
            if m: P.pon(t0 + 0.02 + i * paso, piano(m, 2.0, vm), v)
    # 0-1.5 ilusión (mayor) · 1.55 se cae a menor
    [P.pon(0.02 + i * 0.17, piano(m, 1.6, 0.08 + 0.006 * i)) for i, m in enumerate((60, 64, 67, 72, 76, 79))]; P.pon(0, pad([48, 60, 64, 67], 1.5, 900, 0.2), 0.5)
    P.pon(1.55, piano(45, 3.0, 0.17)); P.pon(1.55, piano(52, 3.0, 0.1)); [P.pon(t, piano(m, 1.8, 0.11)) for t, m in ((1.72, 76), (2.35, 72), (3.0, 69))]; P.pon(1.6, cuerdas(69, 2.1, 0.022, 1600))
    # 3.75-9 April, Diego y los cafés: tierno
    frase(3.75, 0.43, (41, 48, 43), ([57, 60, 65], [55, 60, 64], [55, 59, 62]), (0, 72, 0, 69, 0, 76, 0, 72, 74, 0, 71, 67)); [P.pon(t, cuerdas(m, d, 0.02, 1700)) for t, m, d in ((6.5, 72, 1.0), (7.4, 71, 1.5))]
    # 9-21.5 el hombre: golpe, zumbido grave, reloj muy flojo
    P.pon(9.0, piano(33, 4.0, 0.2)); P.pon(9.0, piano(34, 4.0, 0.12)); P.pon(9.0, pad([33, 40], 12.4, 260, 0.8), 0.9)
    for t, m in ((10.72, 45), (11.22, 46), (11.85, 57), (12.35, 58)): P.pon(t, piano(m, 1.2, 0.13))
    for i in range(16): P.pon(13.1 + i * 0.5, tic(2300 if i % 2 else 1700, 0.05))
    for t, m in ((15.2, 45), (16.8, 44), (18.45, 41), (20.9, 40)): P.pon(t, piano(m, 2.6, 0.12))
    # 21.5-27.3 «pero han venido»: piano solo y un violín
    frase(21.6, 0.46, (45, 41, 48), ([57, 60, 64], [57, 60, 65], [55, 60, 64]), (0, 0, 76, 0, 0, 72, 77, 0, 76, 0, 72, 0), 1.0, 0.1); [P.pon(t, cuerdas(m, d, 0.022, 1600)) for t, m, d in ((23.4, 72, 1.0), (24.3, 69, 1.5), (25.7, 67, 1.5))]
    # 27.35-29.6 el bar a oscuras: tres notas
    P.pon(27.35, piano(43, 3.2, 0.15)); P.pon(27.35, pad([43, 55, 59, 62], 2.3, 520, 0.4), 0.45); [P.pon(t, piano(m, 2.0, 0.1)) for t, m in ((27.8, 74), (28.6, 71), (29.2, 67))]
    # 29.6-36.6 suena el pedido: caja de música y cuerda cálida
    [P.pon(30.0 + i * 0.09, campana(m, 1.2, 0.045)) for i, m in enumerate((72, 76, 79, 84))]
    for i, (b, ac) in enumerate(((48, (60, 64, 67)), (43, (59, 62, 67)), (45, (60, 64, 69)), (41, (60, 65, 69)))):
        t = 30.85 + i * 1.44; P.pon(t, piano(b, 2.2, 0.12)); P.pon(t, pad(list(ac), 1.6, 900, 0.4), 0.4)
        for k in range(4): P.pon(t + k * 0.36, campana((ac + (ac[1],))[k] + 12, 0.9, 0.032)); P.pon(t + k * 0.36, piano((ac + (ac[1],))[k], 1.2, 0.045))
    [P.pon(t, cuerdas(m, 1.5, 0.018, 1500)) for t, m in ((31.6, 76), (33.7, 72), (35.1, 77))]
    # 36.6-38.4 sonrisa · 38.4-40.6 CERRADO: el acorde se queda sin resolver
    [P.pon(36.6 + i * 0.1, piano(m, 2.4, 0.1)) for i, m in enumerate((48, 60, 64, 67, 72, 76))]; P.pon(36.6, pad([48, 60, 64, 67, 72], 1.8, 1100, 0.3), 0.7); [P.pon(t, cuerdas(m, d, 0.03, 1900)) for t, m, d in ((36.7, 76, 0.9), (37.5, 79, 0.9))]
    P.pon(38.4, piano(45, 2.4, 0.13)); P.pon(38.4, pad([45, 52, 57], 2.2, 420, 0.3), 0.6); P.pon(39.25, piano(33, 2.2, 0.2)); P.pon(39.25, piano(39, 2.2, 0.12)); P.pon(39.6, piano(75, 1.6, 0.08))
    # 40.6-45.4 la silla que te guarda: vuelve la luz, tierno
    frase(40.6, 0.4, (48, 41, 43), ([60, 64, 67], [60, 65, 69], [59, 62, 67]), (76, 0, 79, 0, 77, 0, 76, 72, 74, 0, 0, 0), 1.0, 0.11); P.pon(43.8, piano(48, 1.8, 0.12)); P.pon(44.6, piano(72, 1.2, 0.09))
    return P.x[:int(D * SR)]
def noches2b(cues):  # «7 noches» 2, montaje rápido: pizzicato y piano saltarín desde el principio → portazo y reloj → piano tierno con la lámpara → vuelve el ritmo con el pedido y crece hasta el final
    D = 39.2; P = Pista(D + 1.5); b = 0.25
    def piano(m, d=1.4, g=0.14):
        n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.003, d * 0.45 / (0.6 + 0.4 * k), 0, 0.08) for k, a in ((1, 1), (2, 0.42), (3, 0.2), (4, 0.1))), 2600)
    piz = lambda m, g=0.12, d=0.3: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    contra = lambda m, d=0.32, g=0.34: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 520))(int(d * SR))
    escob = lambda g=0.08: (lambda n: g * hp(lp(rng.standard_normal(n), 5200), 2500) * env(n, 0.012, 0.06))(int(0.14 * SR))
    def marcha(t0, t1, prog, mel, v=1.0, lleno=False):   # corcheas a 120: bajo, contratiempo y melodía
        n = int(round((t1 - t0) / b))
        for i in range(n):
            t = t0 + i * b; r, ac = prog[(i // 8) % len(prog)]; k = i % 8
            if k in (0, 4): P.pon(t, contra(r if k == 0 else r + 7 if r < 43 else r - 5), v); P.pon(t, kick(0.42), v)
            if k % 2 == 1: P.pon(t, escob(0.1 if k in (3, 7) else 0.06), v); [P.pon(t, piz(m, 0.045), v) for m in ac]
            if lleno and k in (2, 6): P.pon(t, clap() * 0.22, v)
            m = mel[i % len(mel)]
            if m: P.pon(t, piz(m, 0.1), v); P.pon(t, piano(m, 1.0, 0.075), v)
            if lleno and k == 0: P.pon(t, pad(list(ac), 8 * b, 1100, 0.2), 0.35 * v)
    C, F, G, Am = (48, (60, 64, 67)), (41, (60, 65, 69)), (43, (59, 62, 67)), (45, (60, 64, 69))
    MEL = (76, 0, 79, 76, 0, 74, 72, 0, 77, 0, 81, 77, 0, 76, 74, 0, 74, 0, 79, 74, 0, 72, 71, 0, 72, 74, 76, 0, 79, 0, 0, 0)
    marcha(0, 4.5, (C, F, G), MEL, 0.8)
    # 4.6 solo dos: el ritmo se queda a medias y vuelve
    P.pon(4.6, piano(45, 2.4, 0.16)); [P.pon(t, piano(m, 1.4, 0.11)) for t, m in ((4.85, 72), (5.35, 71), (5.85, 69), (6.35, 64))]; [P.pon(4.6 + i * 0.5, escob(0.07)) for i in range(5)]
    marcha(7.1, 11.6, (F, C, G), (0, 72, 0, 77, 0, 76, 0, 72, 0, 72, 0, 76, 0, 79, 76, 0, 0, 71, 74, 0), 0.75)
    # 11.65 portazo, los cuenta y habla: zumbido grave y reloj
    P.pon(11.65, piano(33, 4.0, 0.22)); P.pon(11.65, piano(34, 4.0, 0.13)); P.pon(11.65, kick(0.9)); P.pon(11.65, pad([33, 40], 10.2, 260, 0.6), 0.9)
    for t, m in ((13.05, 46), (13.82, 57), (14.32, 58)): P.pon(t, piano(m, 1.2, 0.13))
    for i in range(20): P.pon(12.0 + i * 0.5, tic(2300 if i % 2 else 1700, 0.055))
    for t, m in ((14.8, 45), (16.5, 44), (18.0, 43), (19.48, 41), (20.43, 40)): P.pon(t, piano(m, 2.4, 0.13)); P.pon(t, kick(0.5))
    P.pon(19.5, riser(1.9, 0.03))
    # 21.95-28.4 tierno: piano y un violín, sin pararse
    for i, (r, ac, ms) in enumerate((((45, (57, 60, 64), (76, 0, 72, 0))), ((41, (57, 60, 65), (77, 0, 76, 72))), ((48, (55, 60, 64), (76, 0, 79, 0))), ((43, (55, 59, 62), (74, 0, 71, 74))))):
        t = 21.95 + i * 1.62; P.pon(t, piano(r, 2.4, 0.13)); P.pon(t, pad(list(ac), 1.7, 700, 0.3), 0.35)
        for k in range(4): P.pon(t + k * 0.405, piano((ac + (ac[1],))[k], 1.2, 0.055)); ms[k] and P.pon(t + k * 0.405, piano(ms[k], 1.8, 0.105))
        P.pon(t, cuerdas(ms[0], 1.5, 0.018, 1500))
    # 28.48 ¡ding!: vuelve el ritmo y crece
    [P.pon(28.5 + i * 0.09, campana(m, 1.0, 0.05)) for i, m in enumerate((72, 76, 79, 84))]; [P.pon(28.9 + i * 0.125, piz(m, 0.07)) for i, m in enumerate((67, 71, 74, 77))]
    marcha(29.41, 34.41, (C, F, G), MEL, 0.8); marcha(34.53, 38.53, (F, C), tuple(m and m + (0 if i % 16 < 8 else 0) for i, m in enumerate(MEL[8:24])), 0.9, True)
    [P.pon(38.55 + i * 0.03, piano(m, 0.8, 0.1)) for i, m in enumerate((43, 59, 62, 67, 74, 79))]; P.pon(38.55, kick(0.7))   # se queda en sol: pide volver al principio
    return P.x[:int(D * SR)]
def noches3(cues):  # «7 noches» 3: trombón llorón → subida → polka de fiesta a 112 con saxo, que sube de tono en cada pedido → portazo y silencio con reloj → ¡zas! y remate cómico → la fiesta vuelve bajita y acaba en alto
    D = 32.2; P = Pista(D + 1.5); b = 8 / 30   # corchea: la gente bota cada dos
    contra = lambda m, d=0.26, g=0.36: (lambda n: g * lp((0.7 * saw(nota(m), n) + sine(nota(m), n)) * env(n, 0.004, d * 0.6, 0.15, 0.04), 560))(int(d * SR))
    piz = lambda m, g=0.12, d=0.26: (lambda n: g * lp((0.7 * saw(nota(m), n) + 0.6 * sine(nota(m), n)) * env(n, 0.002, 0.09), 2600))(int(d * SR))
    def saxo(m, d, g=0.1):
        n = int(d * SR); t = np.arange(n) / SR; ph = np.cumsum(nota(m) * (1 - 0.03 * np.exp(-t * 30)) * (1 + 0.008 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t * 6))) / SR; x = 0.7 * (2 * (ph % 1) - 1) + 0.5 * np.sign(np.sin(2 * np.pi * ph)); return g * lp(hp(x, 260) * env(n, 0.018, 99, 1, 0.05), 2300 + 900 * np.exp(-t * 9))
    def piano(m, d=0.5, g=0.1): n = int(d * SR); f = nota(m); return g * lp(sum(sine(f * k * (1 + 0.0004 * k * k), n) * a * env(n, 0.003, d * 0.45 / (0.6 + 0.4 * k), 0, 0.05) for k, a in ((1, 1), (2, 0.42), (3, 0.2))), 2800)
    def polka(t0, n, sube, mel, v=1.0, sax=0.085):
        PR = ((41, (57, 60, 65)), (41, (57, 60, 65)), (48, (58, 60, 64)), (41, (57, 60, 65)), (46, (58, 62, 65)), (41, (57, 60, 65)), (48, (58, 60, 64)), (41, (57, 60, 65)))
        for i in range(n):
            t = t0 + i * b; r, ac = PR[(i // 4) % 8]
            if i % 2 == 0: P.pon(t, contra(r + sube if i % 4 == 0 else r + sube + (7 if r < 45 else -5)), v); P.pon(t, kick(0.5), v)
            else: [P.pon(t, piano(m + sube, 0.22, 0.055), v) for m in ac]; P.pon(t, clap() * 0.22, v)
            P.pon(t + b / 2, hat() * 0.35, v); m = mel[i % len(mel)]
            if m:
                L = 1
                while i + L < n and mel[(i + L) % len(mel)] == -1: L += 1
                if m > 0: P.pon(t, saxo(m + sube, L * b * 0.92, sax), v); P.pon(t, piz(m + sube + 12, 0.05), v)
    M1 = (72, 72, 77, 77, 81, 79, 77, 74, 76, 74, 72, 70, 69, 72, 77, 0, 74, 77, 82, 77, 81, 77, 72, 69, 70, 72, 74, 76, 77, -1, 0, 72)
    # 0-1.45 pena de dibujos animados; 1.5-2.6 «¿pero…?»
    [P.pon(t, trombon(m, d, 0.1)) for t, m, d in ((0.0, 60, 0.42), (0.45, 59, 0.42), (0.9, 58, 0.62))]; P.pon(0, pad([41, 53, 56], 1.6, 500, 0.05), 0.6)
    [P.pon(1.55 + i * 0.11, piz(m, 0.1)) for i, m in enumerate((60, 62, 64, 65, 67, 69, 70, 72, 74))]; P.pon(1.5, riser(1.08, 0.13))
    polka(2.6, 20, 0, M1); P.pon(2.6, kick(0.9))
    # 7.93: solo de saxo y piano; cada pedido sube un tono
    for i, m in enumerate((77, 81, 84, 81, 79, 82, 86, 84, 82, 81, 79, 77, 76)): t = 7.93 + i * b / 2; P.pon(t, saxo(m, b * 0.5, 0.13)); i % 2 == 0 and [P.pon(t, piano(q, 0.3, 0.07)) for q in (53 + (i % 4) * 2, 60, 65, 69)]
    [P.pon(7.93 + i * b, kick(0.5) if i % 2 == 0 else clap() * 0.3) for i in range(7)]; [P.pon(7.93 + i * b, contra(41 if i % 4 == 0 else 48)) for i in range(0, 7, 2)]
    polka(9.7, 12, 2, M1[8:20]); polka(12.9, 8, 3, M1[16:24]); polka(15.03, 6, 4, M1[24:30]); polka(16.63, 7, 5, M1[:7]); P.pon(16.7, riser(1.75, 0.05))
    # 18.55 portazo: solo un zumbido y el reloj
    P.pon(18.55, kick(1.0)); P.pon(18.55, piano(29, 4.0, 0.3)); P.pon(18.55, piano(30, 4.0, 0.16)); P.pon(18.6, pad([29, 36, 41], 7.8, 240, 0.5), 0.9); [P.pon(19.0 + i * 0.5, tic(2300 if i % 2 else 1700, 0.06)) for i in range(15)]
    [(P.pon(t, piano(m, 2.0, 0.14)), P.pon(t, kick(0.5))) for t, m in ((22.15, 41), (23.2, 40), (24.3, 39), (25.3, 37))]; [P.pon(25.0 + i * 0.16, piz(m, 0.06)) for i, m in enumerate((60, 61, 62, 63, 64, 65, 66, 67))]
    # 26.4 ¡zas, la corbata!
    P.pon(26.4, clap()); [P.pon(26.4, trombon(m, 0.2, 0.09)) for m in (53, 57, 60)]; [P.pon(26.62 + i * 0.13, saxo(m, 0.12, 0.09)) for i, m in enumerate((72, 71, 70, 69, 68, 67, 65))]; [P.pon(26.65 + i * b, contra(41 if i % 2 == 0 else 48)) for i in range(4)]; [P.pon(26.65 + i * b + b / 2, piz(65, 0.09)) for i in range(4)]
    polka(27.85, 11, 0, M1[:11], 0.62, 0.06); [P.pon(30.8 + i * 0.02, piano(m, 1.2, 0.12)) for i, m in enumerate((41, 53, 57, 60, 65, 69))]; P.pon(30.8, kick(0.8)); P.pon(30.8, saxo(77, 0.35, 0.09))
    return P.x[:int(D * SR)]
def guarda(x, dst):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9; d = int(0.011 * SR); L = x; R = np.concatenate([np.zeros(d), x[:-d]]) * 0.92 + x * 0.08
    pcm = (np.stack([L, R], 1) * 32767).astype(np.int16); tmp = dst + '.wav'
    with wave.open(tmp, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'acompressor=threshold=0.25:ratio=3,loudnorm=I=-16', '-ar', '44100', '-b:a', '192k', dst], check=True); import os; os.remove(tmp)

if __name__ == '__main__':
    tema, dst = sys.argv[1], sys.argv[2]
    if tema == 'thriller': guarda(thriller(), dst)
    else:
        import json; q = json.loads(sys.argv[3]); guarda({'noches3': noches3, 'ultima_uva': ultima_uva, 'ultima_uva2': ultima_uva2, 'noches2': noches2, 'noches2b': noches2b, 'abuelo': abuelo, 'uva': uva, 'salva1': salva1, 'paloma': paloma, 'tictac': tictac, 'oeste': oeste, 'terror': terror, 'carrera': carrera, 'caoscalma': caoscalma, 'pacobar': pacobar, 'viernes': viernes, 'carrera2': carrera2, 'bocina': bocina, 'bocina2': bocina2, 'juego': juego, 'formas': formas, 'rapida': rapida, 'pov': pov, 'misterio': misterio, 'decadas': decadas, 'raros': raros, 'loteria': loteria, 'papanoel': papanoel, 'salud': salud}.get(tema, intenso)(q), dst)
